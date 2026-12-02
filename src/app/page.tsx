import Link from "next/link";
import { ArrowRight, ArrowUpRight, Fingerprint, ScanText, ShieldCheck, Sparkles, Upload, Users } from "lucide-react";
import { HeroVisual } from "@/components/hero-visual";
import { Reveal } from "@/components/reveal";
import { Avatar } from "@/components/avatar";
import { DnaStrand } from "@/components/dna-strand";
import { DEMO_PROFILES, SAMPLE_USER_PROFILE } from "@/lib/demo-profiles";
import { computeCompatibility, findUnlikelyTwin, rankMatches, TIER_LABELS, UNLIKELY_TWIN_CRITERIA } from "@/lib/matching/engine";
import { generateMusicDna } from "@/lib/dna";

const TICKER = ["Bedroom pop", "Afrobeats", "UK drill", "Neo soul", "K-pop", "Shoegaze", "Reggaeton", "House", "Bollywood", "Midwest emo", "Hyperpop", "Jazz", "Country", "Amapiano", "Metalcore", "Lo-fi"];

export default function Home() {
  // Real engine, fictional data: every example below is computed, not hard-coded.
  const sample = { ...SAMPLE_USER_PROFILE };
  const ranked = rankMatches(sample, DEMO_PROFILES).slice(0, 3);
  const unlikely = findUnlikelyTwin(sample, DEMO_PROFILES, { excludeId: ranked[0]?.candidate.id });
  const sampleDna = generateMusicDna(sample);
  const pair = ranked[0];
  const vennLeft = sample.artists.map((a) => a.name);
  const vennRight = pair.candidate.artists.map((a) => a.name);
  const shared = pair.result.sharedArtists;

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="glow-violet animate-drift absolute -right-40 -top-40 h-[640px] w-[640px] rounded-full blur-3xl" />
          <div className="glow-cyan animate-drift absolute -left-60 top-40 h-[520px] w-[520px] rounded-full opacity-60 blur-3xl [animation-delay:-6s]" />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-10 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-24">
          <div>
            <Reveal>
              <p className="eyebrow flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-lime" /> Open-source music matchmaking
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="display mt-6 text-[clamp(3.2rem,9vw,7.6rem)]">
                Your music taste has a <span className="editorial text-lime">soulmate.</span>
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-mist-300 sm:text-xl">
                Somewhere in the world, someone listens exactly like you. Upload your Wrapped and discover your musical
                other half.
              </p>
            </Reveal>
            <Reveal delay={0.18}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link href="/upload" className="btn btn-primary text-sm">
                  Find my twin <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="#how-it-works" className="btn btn-ghost text-sm">
                  How it works
                </Link>
              </div>
              <p className="mt-6 flex items-center gap-2 text-xs text-mist-400">
                <ShieldCheck className="h-4 w-4 text-lime" aria-hidden /> No Spotify login. Screenshots are read on your
                device and never uploaded.
              </p>
            </Reveal>
          </div>
          <HeroVisual />
        </div>

        {/* genre ticker */}
        <div className="relative border-y hairline bg-ink-900/60 py-4" aria-hidden>
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
            {[...TICKER, ...TICKER].map((g, i) => (
              <span key={i} className="flex items-center gap-10 text-sm uppercase tracking-[0.2em] text-mist-400">
                {g} <span className="text-lime">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <Reveal>
          <p className="eyebrow">01 — How it works</p>
          <h2 className="display mt-4 max-w-3xl text-5xl sm:text-7xl">
            Three steps from <span className="editorial text-lime">screenshot</span> to soulmate.
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden rounded-[1.75rem] border hairline bg-white/5 md:grid-cols-3">
          {[
            { n: "01", icon: Upload, title: "Drop your Wrapped", body: "Add screenshots of your top artists, top songs and genres. JPG, PNG or WebP - up to 10 at once." },
            { n: "02", icon: ScanText, title: "We read them on-device", body: "Text recognition runs in your browser. Review what we found, fix typos, add anything we missed." },
            { n: "03", icon: Sparkles, title: "Meet your twin", body: "Get your Music DNA, a real compatibility score, and a card to share. Join the community whenever you like." },
          ].map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08} className="bg-ink-950 p-8 sm:p-10">
              <div className="flex items-start justify-between">
                <span className="num text-7xl text-outline">{s.n}</span>
                <s.icon className="h-6 w-6 text-lime" aria-hidden />
              </div>
              <h3 className="display mt-10 text-3xl">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-mist-300">{s.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* MUSIC DNA */}
      <section className="relative overflow-hidden border-y hairline bg-ink-900">
        <div className="glow-pink absolute -right-40 top-10 h-[500px] w-[500px] rounded-full blur-3xl" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-32">
          <Reveal>
            <p className="eyebrow">02 — Music DNA</p>
            <h2 className="display mt-4 text-5xl sm:text-7xl">
              Your taste, <span className="editorial text-pink">decoded.</span>
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-mist-300">
              We turn your confirmed artists, songs and genres into a visual fingerprint: your genre families, listening
              patterns and an archetype built from what you actually play. No guesses about your personality, no AI
              making things up.
            </p>
            <Link href="/upload" className="btn btn-ghost mt-8">
              Build my Music DNA <Fingerprint className="h-4 w-4" />
            </Link>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="panel relative overflow-hidden p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="demo-badge">Example · Sample data</span>
                <span className="eyebrow">Music DNA</span>
              </div>
              <p className="display mt-6 text-4xl sm:text-5xl">{sampleDna.archetype}</p>
              <DnaStrand values={sampleDna.fingerprint} palette={sampleDna.palette} className="mt-6 h-28" />
              <div className="mt-6 space-y-3">
                {sampleDna.families.slice(0, 3).map((f) => (
                  <div key={f.family}>
                    <div className="flex justify-between text-sm">
                      <span>{f.label}</span>
                      <span className="num text-mist-300">{Math.round(f.share * 100)}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${f.share * 100}%`, background: f.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* COMPATIBILITY */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <p className="eyebrow">03 — Twin compatibility</p>
            <h2 className="display mt-4 text-5xl sm:text-7xl">
              A score you can <span className="editorial text-cyan">actually explain.</span>
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-mist-300">
              No random numbers. We compare your lists using Jaccard similarity: how much you share, divided by
              everything either of you listens to. Spellings, accents and duplicates are cleaned up first.
            </p>
            <div className="mt-8 inline-flex items-baseline gap-3 rounded-2xl border hairline bg-ink-900 px-5 py-4 font-mono text-sm sm:text-base">
              <span className="text-lime">J(A,B)</span> = |A ∩ B| ÷ |A ∪ B|
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="space-y-6">
              {[
                { label: "Shared artists", w: 50, color: "#D6FF66" },
                { label: "Shared songs", w: 30, color: "#FF4FD8" },
                { label: "Shared genres", w: 20, color: "#4FF0FF" },
              ].map((r) => (
                <div key={r.label} className="panel flex items-center gap-6 p-6">
                  <span className="num w-24 text-6xl" style={{ color: r.color }}>
                    {r.w}
                    <span className="text-2xl">%</span>
                  </span>
                  <div className="flex-1">
                    <p className="display text-2xl">{r.label}</p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${r.w * 2}%`, background: r.color }} />
                    </div>
                  </div>
                </div>
              ))}
              <p className="text-sm text-mist-400">
                Missing a category? Weights are rebalanced across the categories both of you have, so an empty list never
                skews your score.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SHARED ARTISTS */}
      <section className="relative overflow-hidden border-y hairline bg-ink-900">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <Reveal>
            <p className="eyebrow">04 — Shared artists</p>
            <h2 className="display mt-4 max-w-4xl text-5xl sm:text-7xl">
              Where your worlds <span className="editorial text-lime">overlap.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-14 grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
              <div className="flex flex-wrap justify-center gap-2 md:justify-end">
                {vennLeft.filter((a) => !shared.includes(a)).map((a) => (
                  <span key={a} className="chip text-mist-300">{a}</span>
                ))}
              </div>
              <div className="relative mx-auto flex h-60 w-72 items-center justify-center">
                <div className="absolute left-0 top-0 h-60 w-60 rounded-full border-2 border-lime/70 bg-lime/5" />
                <div className="absolute right-0 top-0 h-60 w-60 rounded-full border-2 border-violet/70 bg-violet/10" />
                <div className="relative z-10 flex max-w-[7rem] flex-col items-center gap-1.5 text-center">
                  {shared.map((a) => (
                    <span key={a} className="rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-ink-950">{a}</span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-2 md:justify-start">
                {vennRight.filter((a) => !shared.includes(a)).map((a) => (
                  <span key={a} className="chip text-mist-300">{a}</span>
                ))}
              </div>
            </div>
            <p className="mt-8 text-center text-sm text-mist-400">
              <span className="demo-badge mr-2">Demo</span> Sample listener vs. fictional profile “{pair.candidate.displayName}”,
              computed live by the matching engine.
            </p>
          </Reveal>
        </div>
      </section>

      {/* UNLIKELY TWIN */}
      <section className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow">05 — The Unlikely Twin</p>
            <h2 className="display mt-4 text-5xl sm:text-7xl">
              Same genres. <span className="editorial text-violet">Different artists.</span>
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-mist-300">
              Your Unlikely Twin shares your genres, a real musical connection, but plays a different set of artists
              and songs. They&apos;re the best person to steal new music from.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-mist-300">
              <li className="flex gap-3"><span className="text-lime">→</span> At least {UNLIKELY_TWIN_CRITERIA.minSharedGenres} genre in common and a genre mix {Math.round(UNLIKELY_TWIN_CRITERIA.minFamilySimilarity * 100)}%+ alike</li>
              <li className="flex gap-3"><span className="text-lime">→</span> At most {Math.round(UNLIKELY_TWIN_CRITERIA.maxArtistJaccard * 100)}% of artists and {Math.round(UNLIKELY_TWIN_CRITERIA.maxTrackJaccard * 100)}% of songs in common</li>
              <li className="flex gap-3"><span className="text-lime">→</span> At least {UNLIKELY_TWIN_CRITERIA.minNewArtists} artists you don&apos;t already have</li>
            </ul>
            <p className="mt-6 text-sm text-mist-400">If nobody qualifies, we say so instead of forcing a match.</p>
          </Reveal>
          <Reveal delay={0.1}>
            {unlikely.found ? (
              <div className="panel relative overflow-hidden p-8">
                <div className="glow-violet absolute -right-20 -top-20 h-64 w-64 rounded-full blur-2xl" aria-hidden />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="demo-badge">Demo · fictional profile</span>
                    <span className="eyebrow">Unlikely twin</span>
                  </div>
                  <div className="mt-6 flex items-center gap-4">
                    <Avatar seed={unlikely.twin.candidate.id} hue={unlikely.twin.candidate.hue} size={64} />
                    <div>
                      <p className="display text-3xl">{unlikely.twin.candidate.displayName}</p>
                      <p className="text-sm text-mist-400">{unlikely.twin.candidate.blurb}</p>
                    </div>
                  </div>
                  <div className="mt-8 grid grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-ink-950/60 p-4">
                      <p className="num text-4xl text-cyan">{unlikely.twin.result.sharedGenres.length}</p>
                      <p className="mt-1 text-xs text-mist-400">shared genres</p>
                    </div>
                    <div className="rounded-2xl bg-ink-950/60 p-4">
                      <p className="num text-4xl text-violet">{Math.round(unlikely.twin.artistJaccard * 100)}%</p>
                      <p className="mt-1 text-xs text-mist-400">artist overlap</p>
                    </div>
                    <div className="rounded-2xl bg-ink-950/60 p-4">
                      <p className="num text-4xl text-lime">{unlikely.twin.result.score}%</p>
                      <p className="mt-1 text-xs text-mist-400">overall score</p>
                    </div>
                  </div>
                  <ul className="mt-6 space-y-2 text-sm text-mist-300">
                    {unlikely.twin.why.slice(0, 3).map((w) => (
                      <li key={w} className="flex gap-2"><span className="text-violet">✦</span> {w}</li>
                    ))}
                  </ul>
                  <p className="eyebrow mt-8">Artists to explore</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {unlikely.twin.artistsToExplore.map((a) => (
                      <span key={a} className="chip">{a}</span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="panel p-8 text-mist-300">{unlikely.reason} {unlikely.suggestion}</div>
            )}
          </Reveal>
        </div>
      </section>

      {/* EXAMPLE RESULTS */}
      <section className="border-y hairline bg-ink-900">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <Reveal>
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="eyebrow">06 — Example twin results</p>
                <h2 className="display mt-4 text-5xl sm:text-7xl">
                  What a match <span className="editorial text-pink">looks like.</span>
                </h2>
              </div>
              <p className="max-w-sm text-sm text-mist-400">
                <span className="demo-badge mr-2">Demo</span> These are fictional sample profiles, scored against a sample
                listener with the real algorithm.
              </p>
            </div>
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {ranked.map((m, i) => {
              const r = computeCompatibility(sample, m.candidate);
              return (
                <Reveal key={m.candidate.id} delay={i * 0.08}>
                  <article className="panel flex h-full flex-col p-7">
                    <div className="flex items-center justify-between">
                      <Avatar seed={m.candidate.id} hue={m.candidate.hue} size={48} />
                      <span className="demo-badge">Demo</span>
                    </div>
                    <p className="num mt-8 text-8xl text-lime">
                      {r.score}
                      <span className="text-4xl">%</span>
                    </p>
                    <p className="eyebrow mt-2">{TIER_LABELS[r.tier]}</p>
                    <p className="display mt-6 text-2xl">{m.candidate.displayName}</p>
                    <p className="text-sm text-mist-400">{m.candidate.blurb}</p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {r.sharedArtists.slice(0, 3).map((a) => (
                        <span key={a} className="chip border-lime/40 text-lime">{a}</span>
                      ))}
                      {r.sharedGenres.slice(0, 2).map((g) => (
                        <span key={g} className="chip border-cyan/40 text-cyan">{g}</span>
                      ))}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="glow-lime absolute left-1/2 top-1/2 h-[700px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-5xl px-4 py-28 text-center sm:px-6 lg:py-40">
          <Reveal>
            <Users className="mx-auto h-8 w-8 text-lime" aria-hidden />
            <h2 className="display mt-6 text-[clamp(3rem,9vw,7.5rem)]">
              Someone out there has your <span className="editorial text-lime">exact</span> playlist.
            </h2>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/upload" className="btn btn-primary">
                Find my twin <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/review?start=manual" className="btn btn-ghost">
                No screenshots? Type it in <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
