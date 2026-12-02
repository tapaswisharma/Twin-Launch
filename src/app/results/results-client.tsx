"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { Compass, Loader2, RefreshCw, Sparkles, Users } from "lucide-react";
import { useProfile } from "@/lib/store";
import { DEMO_PROFILES } from "@/lib/demo-profiles";
import {
  findUnlikelyTwin,
  rankMatches,
  TIER_LABELS,
  UNLIKELY_TWIN_CRITERIA,
  type RankedMatch,
  type UnlikelyTwinOutcome,
} from "@/lib/matching/engine";
import { FAMILY_LABELS } from "@/lib/matching/genres";
import { buildShareCardData } from "@/lib/share-card";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CandidateProfile, MusicProfile } from "@/lib/types";
import { Avatar } from "@/components/avatar";
import { ShareCard } from "@/components/share-card";
import { NoProfile } from "@/app/music-dna/dna-client";

type Mode = "community" | "demo";

type CommunityState =
  | { kind: "loading" }
  | { kind: "not-configured" }
  | { kind: "signed-out" }
  | { kind: "no-profile" }
  | { kind: "not-opted-in" }
  | { kind: "error"; message: string }
  | { kind: "ok"; me: MusicProfile; candidates: CandidateProfile[]; poolSize: number };

function SourceBadge({ source }: { source: CandidateProfile["source"] }) {
  return source === "demo" ? <span className="demo-badge">Demo · fictional</span> : <span className="real-badge">Real member</span>;
}

function CountUp({ to }: { to: number }) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) {
      setV(to);
      return;
    }
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to, reduce]);
  return <>{v}</>;
}

function ScoreRing({ score }: { score: number }) {
  const r = 120;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" aria-hidden>
      <defs>
        <linearGradient id="ring" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#D6FF66" />
          <stop offset="60%" stopColor="#4FF0FF" />
          <stop offset="100%" stopColor="#9B5CFF" />
        </linearGradient>
      </defs>
      <circle cx="140" cy="140" r={r} fill="none" stroke="rgba(238,242,238,0.08)" strokeWidth="14" />
      <motion.circle
        cx="140"
        cy="140"
        r={r}
        fill="none"
        stroke="url(#ring)"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - score / 100) }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

function ListBlock({ title, items, tone, empty }: { title: string; items: string[]; tone: "lime" | "pink" | "cyan" | "mist"; empty: string }) {
  const cls = { lime: "border-lime/40 text-lime", pink: "border-pink/40 text-pink", cyan: "border-cyan/40 text-cyan", mist: "text-mist-300" }[tone];
  return (
    <div>
      <p className="eyebrow">
        {title} <span className="num text-mist-300">· {items.length}</span>
      </p>
      {items.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {items.slice(0, 12).map((x) => (
            <span key={x} className={`chip ${cls}`}>{x}</span>
          ))}
          {items.length > 12 && <span className="chip text-mist-400">+{items.length - 12} more</span>}
        </div>
      ) : (
        <p className="mt-3 text-sm text-mist-400">{empty}</p>
      )}
    </div>
  );
}

function MatchReveal({ me, match }: { me: MusicProfile; match: RankedMatch }) {
  const { candidate, result } = match;
  const score = result.score ?? 0;
  return (
    <motion.section
      key={candidate.id}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="panel relative overflow-hidden p-6 sm:p-10"
      aria-labelledby="match-title"
    >
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="glow-lime absolute -left-20 top-0 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl" />
        <div className="glow-violet absolute -right-24 -top-10 h-[480px] w-[480px] rounded-full blur-3xl" />
      </div>
      <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[320px]">
          <ScoreRing score={score} />
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <p className="num text-[6.5rem] leading-none text-lime sm:text-[7.5rem]">
              <CountUp to={score} />
              <span className="text-5xl">%</span>
            </p>
            <p className="eyebrow mt-2">{TIER_LABELS[result.tier]}</p>
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <SourceBadge source={candidate.source} />
            {candidate.wrappedYear && <span className="chip text-xs text-mist-400">Wrapped {candidate.wrappedYear}</span>}
          </div>
          <div className="mt-6 flex items-center gap-4">
            <Avatar seed={candidate.id} hue={candidate.hue} size={72} />
            <div className="min-w-0">
              <p className="text-sm text-mist-400">Your {candidate.source === "demo" ? "demo " : ""}twin</p>
              <h2 id="match-title" className="display truncate text-4xl sm:text-5xl">{candidate.displayName}</h2>
              {candidate.blurb && <p className="text-mist-300">{candidate.blurb}</p>}
            </div>
          </div>
          <ul className="mt-8 space-y-2.5">
            {result.explanation.map((line) => (
              <li key={line} className="flex gap-3 text-mist-100">
                <span className="mt-1 text-lime">✦</span> {line}
              </li>
            ))}
          </ul>
          <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
            {result.categories.map((c) => (
              <div key={c.category} className="rounded-2xl bg-ink-950/60 p-3 sm:p-4">
                <p className="text-[0.7rem] uppercase tracking-[0.14em] text-mist-400">{c.category === "tracks" ? "songs" : c.category}</p>
                <p className="num mt-1 text-2xl sm:text-3xl">{c.jaccard === null ? "–" : `${Math.round(c.jaccard * 100)}%`}</p>
                <p className="text-[0.7rem] text-mist-400">
                  {c.jaccard === null ? "not compared" : `${c.intersection}/${c.union} · weight ${Math.round(c.appliedWeight * 100)}%`}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-12 grid gap-8 border-t hairline pt-10 md:grid-cols-3">
        <ListBlock title="Shared artists" items={result.sharedArtists} tone="lime" empty="No artists in common." />
        <ListBlock title="Shared songs" items={result.sharedTracks.map((t) => (t.artist ? `${t.title} – ${t.artist}` : t.title))} tone="pink" empty="No songs in common." />
        <ListBlock
          title="Shared genres"
          items={result.sharedGenres.length ? result.sharedGenres : result.sharedFamilies.map((f) => `${FAMILY_LABELS[f]} (family)`)}
          tone="cyan"
          empty="No genres to compare."
        />
      </div>

      <div className="relative mt-10 grid gap-8 border-t hairline pt-10 md:grid-cols-2">
        <div>
          <p className="display text-2xl">Only you</p>
          <p className="text-sm text-mist-400">What you could introduce {candidate.displayName} to.</p>
          <div className="mt-4">
            <ListBlock title="Artists" items={result.uniqueArtistsA} tone="mist" empty="Nothing - they have all your artists." />
          </div>
        </div>
        <div>
          <p className="display text-2xl">Only {candidate.displayName}</p>
          <p className="text-sm text-mist-400">Your next discoveries.</p>
          <div className="mt-4">
            <ListBlock title="Artists" items={result.uniqueArtistsB} tone="mist" empty="Nothing new here." />
          </div>
        </div>
      </div>

      <div className="relative mt-12 border-t hairline pt-10">
        <ShareCard
          data={buildShareCardData(result, {
            youName: me.displayName || "Me",
            twinName: candidate.displayName,
            isDemo: candidate.source === "demo",
          })}
        />
      </div>
    </motion.section>
  );
}

function UnlikelyTwinSection({ me, outcome }: { me: MusicProfile; outcome: UnlikelyTwinOutcome }) {
  const c = UNLIKELY_TWIN_CRITERIA;
  return (
    <section className="panel relative overflow-hidden p-6 sm:p-10" aria-labelledby="unlikely-title">
      <div className="glow-pink pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full blur-3xl" aria-hidden />
      <div className="relative">
        <p className="eyebrow">The Unlikely Twin</p>
        <h2 id="unlikely-title" className="display mt-3 text-4xl sm:text-5xl">
          Same genres. <span className="editorial text-violet">Different artists.</span>
        </h2>
        <p className="mt-3 max-w-2xl text-mist-300">
          Someone who shares your genres but plays a different set of artists and songs. A real musical connection,
          and the best person to discover new music from.
        </p>
        <details className="mt-4 max-w-2xl text-sm text-mist-300">
          <summary className="cursor-pointer text-mist-100">How we pick an Unlikely Twin</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>At least {c.minSharedGenres} genre in common with you, and a genre mix at least {Math.round(c.minFamilySimilarity * 100)}% alike.</li>
            <li>At most {Math.round(c.maxArtistJaccard * 100)}% of artists and {Math.round(c.maxTrackJaccard * 100)}% of songs in common.</li>
            <li>At least {c.minNewArtists} artists you don&apos;t have yet.</li>
            <li>It&apos;s never your best overall twin. Among those who qualify, the strongest genre connection wins.</li>
          </ul>
          <p className="mt-2">Their compatibility score below is the normal score, calculated exactly like every other match.</p>
        </details>
        {outcome.found ? (
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="flex items-center gap-4">
                <Avatar seed={outcome.twin.candidate.id} hue={outcome.twin.candidate.hue} size={64} />
                <div className="min-w-0">
                  <SourceBadge source={outcome.twin.candidate.source} />
                  <p className="display mt-2 truncate text-3xl">{outcome.twin.candidate.displayName}</p>
                  {outcome.twin.candidate.blurb && <p className="text-sm text-mist-400">{outcome.twin.candidate.blurb}</p>}
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-ink-950/60 p-3">
                  <p className="num text-3xl text-cyan">{outcome.twin.result.sharedGenres.length}</p>
                  <p className="text-xs text-mist-400">shared genre{outcome.twin.result.sharedGenres.length === 1 ? "" : "s"}</p>
                </div>
                <div className="rounded-2xl bg-ink-950/60 p-3">
                  <p className="num text-3xl text-violet">{Math.round(outcome.twin.artistJaccard * 100)}%</p>
                  <p className="text-xs text-mist-400">artist overlap</p>
                </div>
                <div className="rounded-2xl bg-ink-950/60 p-3">
                  <p className="num text-3xl text-lime">{outcome.twin.result.score}%</p>
                  <p className="text-xs text-mist-400">overall score</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {outcome.twin.result.sharedGenres.map((g) => (
                  <span key={g} className="chip border-cyan/40 text-cyan">{g}</span>
                ))}
              </div>
            </div>
            <div>
              <p className="eyebrow">Why they&apos;re your Unlikely Twin</p>
              <ul className="mt-4 space-y-2.5">
                {outcome.twin.why.map((line) => (
                  <li key={line} className="flex gap-3 text-mist-100">
                    <span className="mt-1 text-violet">✦</span> {line}
                  </li>
                ))}
              </ul>
              <p className="eyebrow mt-8">Artists to explore</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {outcome.twin.artistsToExplore.map((a) => (
                  <span key={a} className="chip">{a}</span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2">
              <ShareCard
                data={buildShareCardData(outcome.twin.result, {
                  youName: me.displayName || "Me",
                  twinName: outcome.twin.candidate.displayName,
                  isDemo: outcome.twin.candidate.source === "demo",
                  kind: "unlikely",
                })}
              />
            </div>
          </div>
        ) : (
          <div className="mt-8 max-w-2xl rounded-2xl border border-dashed border-white/15 bg-ink-950/50 p-6">
            <p className="display text-2xl">No Unlikely Twin yet</p>
            <p className="mt-2 text-mist-300">{outcome.reason}</p>
            <p className="mt-2 text-sm text-mist-400">{outcome.suggestion}</p>
            <Link href="/music-dna" className="btn btn-ghost btn-sm mt-5">Edit my profile</Link>
          </div>
        )}
      </div>
    </section>
  );
}

function MatchExperience({ me, candidates, label }: { me: MusicProfile; candidates: CandidateProfile[]; label: string }) {
  const ranked = useMemo(() => rankMatches(me, candidates), [me, candidates]);
  // The Unlikely Twin is always someone other than your best overall twin.
  const unlikely = useMemo(() => findUnlikelyTwin(me, candidates, { excludeId: ranked[0]?.candidate.id }), [me, candidates, ranked]);
  const [selected, setSelected] = useState<string | null>(null);
  const current = ranked.find((m) => m.candidate.id === selected) ?? ranked[0];

  if (!current) {
    return (
      <div className="panel p-8 text-mist-300">
        We couldn&apos;t compare your profile with anyone yet - try adding more artists, songs or genres.
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <MatchReveal me={me} match={current} />

      <section className="panel p-6 sm:p-8" aria-labelledby="more-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="more-title" className="display text-3xl">{label}</h2>
          <p className="text-sm text-mist-400">Tap a profile to compare.</p>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ranked.slice(0, 9).map((m, i) => (
            <li key={m.candidate.id}>
              <button
                onClick={() => {
                  setSelected(m.candidate.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                  m.candidate.id === current.candidate.id ? "border-lime bg-lime/5" : "hairline hover:border-white/30"
                }`}
              >
                <span className="num w-6 text-mist-400">{i + 1}</span>
                <Avatar seed={m.candidate.id} hue={m.candidate.hue} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.candidate.displayName}</span>
                  <span className="block text-xs text-mist-400">{m.result.sharedArtists.length} shared artist{m.result.sharedArtists.length === 1 ? "" : "s"}</span>
                </span>
                <span className="num text-2xl text-lime">{m.result.score}%</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <UnlikelyTwinSection me={me} outcome={unlikely} />
    </div>
  );
}

export function ResultsClient() {
  const router = useRouter();
  const params = useSearchParams();
  const [profile] = useProfile();
  const configured = isSupabaseConfigured();
  const [community, setCommunity] = useState<CommunityState>(configured ? { kind: "loading" } : { kind: "not-configured" });
  const requested = params.get("mode") as Mode | null;
  const [mode, setMode] = useState<Mode>(requested === "community" || requested === "demo" ? requested : "demo");
  const [autoPicked, setAutoPicked] = useState(requested !== null);

  const loadCommunity = async () => {
    if (!configured) return;
    setCommunity({ kind: "loading" });
    try {
      const res = await fetch("/api/community/matches", { cache: "no-store" });
      if (res.status === 401) return setCommunity({ kind: "signed-out" });
      if (res.status === 503) return setCommunity({ kind: "not-configured" });
      const data = await res.json();
      if (!res.ok) return setCommunity({ kind: "error", message: data.error ?? "Something went wrong." });
      if (data.state === "no-profile") return setCommunity({ kind: "no-profile" });
      if (data.state === "not-opted-in") return setCommunity({ kind: "not-opted-in" });
      setCommunity({ kind: "ok", me: data.me, candidates: data.candidates, poolSize: data.poolSize });
    } catch {
      setCommunity({ kind: "error", message: "Couldn't reach the server." });
    }
  };

  useEffect(() => {
    void loadCommunity();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prefer real matches when there are some (unless the URL asked for a mode).
  useEffect(() => {
    if (autoPicked || community.kind === "loading") return;
    if (community.kind === "ok" && community.candidates.length > 0) setMode("community");
    setAutoPicked(true);
  }, [community, autoPicked]);

  const switchMode = (m: Mode) => {
    setMode(m);
    router.replace(`/results?mode=${m}`, { scroll: false });
  };

  if (profile === undefined) return <div className="h-96 animate-pulse rounded-[1.75rem] bg-ink-900" aria-busy="true" />;

  return (
    <div>
      <div role="tablist" aria-label="Match source" className="inline-flex rounded-full border hairline bg-ink-900 p-1">
        {([
          ["community", "Real community", Users],
          ["demo", "Demo profiles", Sparkles],
        ] as const).map(([m, label, Icon]) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => switchMode(m)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm transition sm:px-5 ${mode === m ? "bg-lime font-semibold text-ink-950" : "text-mist-300 hover:text-white"}`}
          >
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {mode === "demo" ? (
          profile === null ? (
            <NoProfile what="your demo matches" />
          ) : (
            <>
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-pink/40 bg-pink/10 p-4 text-sm">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-pink" aria-hidden />
                <p>
                  <strong>Demo mode.</strong> You&apos;re being compared with {DEMO_PROFILES.length} fictional profiles
                  created for testing. They are not real people. The scores are real calculations from your confirmed
                  profile.
                </p>
              </div>
              <MatchExperience me={profile} candidates={DEMO_PROFILES} label="Other demo matches" />
            </>
          )
        ) : (
          <CommunityView state={community} onRetry={loadCommunity} onDemo={() => switchMode("demo")} hasLocal={!!profile} />
        )}
      </div>
    </div>
  );
}

function CommunityView({ state, onRetry, onDemo, hasLocal }: { state: CommunityState; onRetry: () => void; onDemo: () => void; hasLocal: boolean }) {
  if (state.kind === "loading") {
    return (
      <div className="panel flex items-center gap-3 p-8 text-mist-300">
        <Loader2 className="h-5 w-5 animate-spin text-lime" /> Looking for real twins…
      </div>
    );
  }
  if (state.kind === "ok" && state.candidates.length > 0) {
    return (
      <>
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-lime/40 bg-lime/10 p-4 text-sm">
          <Users className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden />
          <p>
            <strong>Real community matches.</strong> Compared using your saved community profile against{" "}
            {state.poolSize} member{state.poolSize === 1 ? "" : "s"} who opted in to discovery.
          </p>
        </div>
        <MatchExperience me={state.me} candidates={state.candidates} label="More real matches" />
      </>
    );
  }

  const content: Record<string, { title: string; body: string; action?: React.ReactNode }> = {
    "not-configured": {
      title: "Community matching isn't switched on here yet",
      body: "This copy of Twin Finder hasn't been connected to a database, so there are no real members to match with. The demo shows exactly how matching works.",
    },
    "signed-out": {
      title: "Sign in to meet real twins",
      body: "Create a free account, save your Music DNA and opt in to discovery. Only your nickname and music lists are ever shared.",
      action: <Link href="/dashboard" className="btn btn-primary btn-sm">Sign in</Link>,
    },
    "no-profile": {
      title: "Save your Music DNA first",
      body: hasLocal ? "Your profile is only on this device. Save it to the community from your dashboard." : "Create your profile, then save it from your dashboard.",
      action: <Link href={hasLocal ? "/dashboard" : "/upload"} className="btn btn-primary btn-sm">{hasLocal ? "Go to dashboard" : "Upload Wrapped"}</Link>,
    },
    "not-opted-in": {
      title: "Discovery is off",
      body: "To see real matches you need to be discoverable too. Turn on discovery in your dashboard - you can switch it off any time.",
      action: <Link href="/dashboard" className="btn btn-primary btn-sm">Turn on discovery</Link>,
    },
    ok: {
      title: "The community is still growing",
      body: "No other members have opted in to discovery yet, so there's nobody real to match you with right now. Check back soon - and try the demo in the meantime.",
    },
    error: {
      title: "Couldn't load community matches",
      body: state.kind === "error" ? state.message : "",
      action: (
        <button className="btn btn-ghost btn-sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      ),
    },
  };
  const c = content[state.kind];
  return (
    <div className="panel relative overflow-hidden p-8 sm:p-12">
      <div className="glow-cyan pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full blur-3xl" aria-hidden />
      <div className="relative max-w-2xl">
        <Compass className="h-8 w-8 text-lime" aria-hidden />
        <h2 className="display mt-5 text-4xl">{c.title}</h2>
        <p className="mt-3 text-lg text-mist-300">{c.body}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {c.action}
          <button className="btn btn-ghost btn-sm" onClick={onDemo}>
            <Sparkles className="h-4 w-4" /> Try demo matches
          </button>
        </div>
      </div>
    </div>
  );
}
