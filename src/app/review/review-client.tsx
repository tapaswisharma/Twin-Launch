"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, ArrowRightLeft, Disc3, Mic2, Plus, Shapes, Sparkles, Trash2 } from "lucide-react";
import { saveDraft, saveProfile, useDraft, type Draft } from "@/lib/store";
import { GENRE_SUGGESTIONS } from "@/lib/matching/genres";
import { normalizeArtist, normalizeGenre, normalizeTrackTitle } from "@/lib/matching/normalize";
import { LIMITS } from "@/lib/limits";

type Tab = "artists" | "tracks" | "genres";
interface Row {
  id: string;
  name: string;
  artist: string;
  rank?: number;
  uncertain?: boolean;
}

let rid = 0;
const newId = () => `r${++rid}`;

function fromDraft(d: Draft) {
  return {
    artists: d.artists.map((a) => ({ id: newId(), name: a.name, artist: "", rank: a.rank, uncertain: (a as { uncertain?: boolean }).uncertain })),
    tracks: d.tracks.map((t) => ({ id: newId(), name: t.title, artist: t.artist ?? "", rank: t.rank, uncertain: (t as { uncertain?: boolean }).uncertain })),
    genres: d.genres.map((g) => ({ id: newId(), name: g.name, artist: "", rank: g.rank, uncertain: (g as { uncertain?: boolean }).uncertain })),
  };
}

const TAB_META: Record<Tab, { label: string; icon: typeof Mic2; placeholder: string }> = {
  artists: { label: "Artists", icon: Mic2, placeholder: "Add an artist, e.g. Mitski" },
  tracks: { label: "Songs", icon: Disc3, placeholder: "Add a song title" },
  genres: { label: "Genres", icon: Shapes, placeholder: "Add a genre, e.g. Indie pop" },
};

const keyFor = (tab: Tab, r: Row) =>
  tab === "artists" ? normalizeArtist(r.name) : tab === "genres" ? normalizeGenre(r.name) : `${normalizeTrackTitle(r.name)}|${normalizeArtist(r.artist)}`;

export function ReviewClient() {
  const router = useRouter();
  const params = useSearchParams();
  const [draft] = useDraft();
  const [lists, setLists] = useState<Record<Tab, Row[]> | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [year, setYear] = useState<string>("");
  const [tab, setTab] = useState<Tab>("artists");
  const [newName, setNewName] = useState("");
  const [newArtist, setNewArtist] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Initialise from the stored draft (or start a manual one).
  useEffect(() => {
    if (draft === undefined || lists) return;
    if (draft === null) {
      if (params.get("start") === "manual") {
        const d: Draft = { artists: [], tracks: [], genres: [], wrappedYear: null, warnings: [], origin: "manual", screenshotCount: 0, createdAt: new Date().toISOString() };
        saveDraft(d);
      }
      return;
    }
    setLists(fromDraft(draft));
    setYear(draft.wrappedYear ? String(draft.wrappedYear) : "");
    if (draft.origin === "sample") setDisplayName("Sample listener");
  }, [draft, lists, params]);

  // Keep the draft in sync so a refresh doesn't lose edits.
  useEffect(() => {
    if (!lists || !draft) return;
    saveDraft({
      ...draft,
      artists: lists.artists.filter((r) => r.name.trim()).map((r) => ({ name: r.name, rank: r.rank })),
      tracks: lists.tracks.filter((r) => r.name.trim()).map((r) => ({ title: r.name, artist: r.artist || undefined, rank: r.rank })),
      genres: lists.genres.filter((r) => r.name.trim()).map((r) => ({ name: r.name, rank: r.rank })),
      wrappedYear: year ? Number(year) : null,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only persist when the user edits
  }, [lists, year]);

  const duplicates = useMemo(() => {
    const out = new Set<string>();
    if (!lists) return out;
    for (const t of ["artists", "tracks", "genres"] as Tab[]) {
      const seen = new Map<string, string>();
      for (const r of lists[t]) {
        const k = keyFor(t, r);
        if (!k || k === "|") continue;
        if (seen.has(k)) out.add(r.id);
        else seen.set(k, r.id);
      }
    }
    return out;
  }, [lists]);

  if (draft === undefined) {
    return <div className="h-64 animate-pulse rounded-[1.75rem] bg-ink-900" aria-busy="true" aria-label="Loading" />;
  }

  if (draft === null && params.get("start") !== "manual") {
    return (
      <div className="panel mx-auto max-w-xl p-10 text-center">
        <p className="display text-3xl">Nothing to review yet</p>
        <p className="mt-3 text-mist-300">Upload your Wrapped screenshots first, or type your music in by hand.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/upload" className="btn btn-primary">Upload screenshots</Link>
          <Link href="/review?start=manual" className="btn btn-ghost">Enter manually</Link>
        </div>
      </div>
    );
  }

  if (!lists) return <div className="h-64 animate-pulse rounded-[1.75rem] bg-ink-900" aria-busy="true" />;

  const update = (t: Tab, id: string, patch: Partial<Row>) =>
    setLists((l) => (l ? { ...l, [t]: l[t].map((r) => (r.id === id ? { ...r, ...patch, uncertain: false } : r)) } : l));
  const removeRow = (t: Tab, id: string) => setLists((l) => (l ? { ...l, [t]: l[t].filter((r) => r.id !== id) } : l));
  const moveRow = (from: Tab, to: Tab, id: string) =>
    setLists((l) => {
      if (!l) return l;
      const row = l[from].find((r) => r.id === id);
      if (!row) return l;
      return { ...l, [from]: l[from].filter((r) => r.id !== id), [to]: [...l[to], { ...row, uncertain: false }] };
    });
  const addRow = (t: Tab, name: string, artist = "") => {
    const n = name.trim().slice(0, LIMITS.nameLength);
    if (!n) return;
    setLists((l) => {
      if (!l || l[t].length >= LIMITS.itemsPerCategory) return l;
      const row: Row = { id: newId(), name: n, artist: artist.trim().slice(0, LIMITS.nameLength) };
      if (l[t].some((r) => keyFor(t, r) === keyFor(t, row))) return l;
      return { ...l, [t]: [...l[t], row] };
    });
  };

  const total = lists.artists.length + lists.tracks.length + lists.genres.length;
  const uncertainCount = [...lists.artists, ...lists.tracks, ...lists.genres].filter((r) => r.uncertain).length;
  const current = lists[tab];

  const confirm = () => {
    const clean = (rows: Row[], t: Tab) => {
      const seen = new Set<string>();
      return rows.filter((r) => {
        const k = keyFor(t, r);
        if (!r.name.trim() || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };
    const artists = clean(lists.artists, "artists");
    const tracks = clean(lists.tracks, "tracks");
    const genres = clean(lists.genres, "genres");
    if (artists.length + tracks.length + genres.length === 0) {
      setError("Add at least one artist, song or genre so we have something to match.");
      return;
    }
    const y = year ? Number(year) : null;
    if (y !== null && (!Number.isInteger(y) || y < 2015 || y > new Date().getFullYear() + 1)) {
      setError("That Wrapped year doesn't look right.");
      return;
    }
    saveProfile({
      displayName: displayName.trim().slice(0, LIMITS.displayName) || "Anonymous listener",
      wrappedYear: y,
      artists: artists.map((r) => ({ name: r.name.trim(), rank: r.rank })),
      tracks: tracks.map((r) => ({ title: r.name.trim(), artist: r.artist.trim() || undefined, rank: r.rank })),
      genres: genres.map((r) => ({ name: r.name.trim(), rank: r.rank })),
      confirmedAt: new Date().toISOString(),
    });
    router.push("/music-dna");
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div>
        {draft?.origin === "sample" && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-pink/40 bg-pink/10 p-4 text-sm">
            <Sparkles className="h-4 w-4 shrink-0 text-pink" aria-hidden />
            <span><span className="demo-badge mr-2">Sample</span>This is fictional sample data so you can try the app. Swap in your own any time.</span>
          </div>
        )}
        {draft && draft.warnings.length > 0 && (
          <div className="mb-6 rounded-2xl border border-white/10 bg-ink-900 p-4 text-sm text-mist-300">
            <p className="flex items-center gap-2 font-semibold text-white"><AlertTriangle className="h-4 w-4 text-lime" /> Notes from reading your screenshots</p>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {draft.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        {total === 0 && draft?.origin === "ocr" && (
          <div className="mb-6 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
            We couldn&apos;t read anything usable. Add your top artists and songs below - it takes about a minute.
          </div>
        )}

        {/* Tabs */}
        <div role="tablist" aria-label="Categories" className="flex gap-2 overflow-x-auto pb-1">
          {(Object.keys(TAB_META) as Tab[]).map((t) => {
            const Icon = TAB_META[t].icon;
            const active = tab === t;
            return (
              <button
                key={t}
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${t}`}
                id={`tab-${t}`}
                onClick={() => {
                  setTab(t);
                  setNewName("");
                  setNewArtist("");
                }}
                className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm transition ${
                  active ? "bg-lime font-semibold text-ink-950" : "border hairline text-mist-300 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden /> {TAB_META[t].label}
                <span className={`num rounded-full px-2 text-xs ${active ? "bg-ink-950/15" : "bg-white/10"}`}>{lists[t].length}</span>
              </button>
            );
          })}
        </div>

        <div key={tab} role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="panel mt-5 p-4 sm:p-6">
          {current.length === 0 ? (
            <p className="px-2 py-6 text-center text-mist-400">
              No {TAB_META[tab].label.toLowerCase()} yet. Add them below{tab === "genres" ? " or tap a suggestion" : ""}.
            </p>
          ) : (
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {current.map((r, i) => (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`flex flex-col gap-2 rounded-2xl border p-2 sm:flex-row sm:items-center ${
                      r.uncertain ? "border-pink/40 bg-pink/5" : duplicates.has(r.id) ? "border-danger/40" : "border-transparent bg-ink-950/50"
                    }`}
                  >
                    <div className="flex flex-1 items-center gap-2">
                      <span className="num w-8 shrink-0 text-center text-lg text-mist-400">{r.rank ?? i + 1}</span>
                      <input
                        aria-label={`${tab === "tracks" ? "Song title" : TAB_META[tab].label.slice(0, -1)} ${i + 1}`}
                        className="field py-2"
                        value={r.name}
                        maxLength={LIMITS.nameLength}
                        onChange={(e) => update(tab, r.id, { name: e.target.value })}
                      />
                    </div>
                    {tab === "tracks" && (
                      <input
                        aria-label={`Artist for song ${i + 1}`}
                        placeholder="Artist (optional)"
                        className="field py-2 sm:max-w-[40%]"
                        value={r.artist}
                        maxLength={LIMITS.nameLength}
                        onChange={(e) => update(tab, r.id, { artist: e.target.value })}
                      />
                    )}
                    <div className="flex items-center justify-end gap-1">
                      {r.uncertain && <span className="mr-1 text-[0.7rem] text-pink">check this</span>}
                      {duplicates.has(r.id) && <span className="mr-1 text-[0.7rem] text-danger">duplicate</span>}
                      {tab !== "genres" && (
                        <button
                          className="flex h-9 w-9 items-center justify-center rounded-full text-mist-400 hover:bg-white/10 hover:text-white"
                          title={tab === "artists" ? "Move to songs" : "Move to artists"}
                          aria-label={tab === "artists" ? `Move ${r.name} to songs` : `Move ${r.name} to artists`}
                          onClick={() => moveRow(tab, tab === "artists" ? "tracks" : "artists", r.id)}
                        >
                          <ArrowRightLeft className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        className="flex h-9 w-9 items-center justify-center rounded-full text-mist-400 hover:bg-danger/20 hover:text-danger"
                        aria-label={`Remove ${r.name || "entry"}`}
                        onClick={() => removeRow(tab, r.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}

          <form
            className="mt-4 flex flex-col gap-2 border-t hairline pt-4 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              addRow(tab, newName, newArtist);
              setNewName("");
              setNewArtist("");
            }}
          >
            <input className="field" placeholder={TAB_META[tab].placeholder} value={newName} maxLength={LIMITS.nameLength} onChange={(e) => setNewName(e.target.value)} aria-label={TAB_META[tab].placeholder} />
            {tab === "tracks" && (
              <input className="field sm:max-w-[40%]" placeholder="Artist (optional)" value={newArtist} maxLength={LIMITS.nameLength} onChange={(e) => setNewArtist(e.target.value)} aria-label="Artist for new song" />
            )}
            <button type="submit" className="btn btn-ghost btn-sm shrink-0" disabled={!newName.trim() || current.length >= LIMITS.itemsPerCategory}>
              <Plus className="h-4 w-4" /> Add
            </button>
          </form>

          {tab === "genres" && (
            <div className="mt-4 flex flex-wrap gap-2">
              {GENRE_SUGGESTIONS.filter((g) => !lists.genres.some((r) => normalizeGenre(r.name) === normalizeGenre(g))).map((g) => (
                <button key={g} className="chip text-mist-300 transition hover:border-lime hover:text-lime" onClick={() => addRow("genres", g)}>
                  <Plus className="h-3 w-3" /> {g}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        <div className="panel p-6">
          <p className="eyebrow">Your profile</p>
          <label className="mt-5 block text-sm text-mist-300" htmlFor="displayName">Display name (public if you join the community)</label>
          <input id="displayName" className="field mt-2" placeholder="e.g. NightDriveNina" value={displayName} maxLength={LIMITS.displayName} onChange={(e) => setDisplayName(e.target.value)} />
          <p className="mt-1.5 text-xs text-mist-400">Use a nickname, not your real name or email.</p>
          <label className="mt-5 block text-sm text-mist-300" htmlFor="year">Wrapped year</label>
          <input id="year" className="field mt-2" inputMode="numeric" placeholder="e.g. 2025" value={year} maxLength={4} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />

          <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
            {(["artists", "tracks", "genres"] as Tab[]).map((t) => (
              <div key={t} className="rounded-xl bg-ink-950/60 py-3">
                <dt className="text-[0.7rem] text-mist-400">{TAB_META[t].label}</dt>
                <dd className="num text-2xl">{lists[t].length}</dd>
              </div>
            ))}
          </dl>
          {uncertainCount > 0 && (
            <p className="mt-4 text-xs text-pink">{uncertainCount} entr{uncertainCount === 1 ? "y" : "ies"} marked “check this” - edit or remove them if they&apos;re wrong.</p>
          )}
          {lists.artists.length < 3 && (
            <p className="mt-4 text-xs text-mist-400">Tip: 5+ artists and a few songs make your matches much more accurate.</p>
          )}
          {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
          <button className="btn btn-primary mt-6 w-full" onClick={confirm}>
            Confirm & build DNA <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-3 text-center text-xs text-mist-400">Saved on this device only.</p>
        </div>
      </aside>
    </div>
  );
}
