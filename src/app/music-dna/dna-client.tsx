"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Pencil, Users } from "lucide-react";
import { saveDraft, useProfile } from "@/lib/store";
import { generateMusicDna } from "@/lib/dna";
import { DnaStrand } from "@/components/dna-strand";
import { Avatar } from "@/components/avatar";
import type { MusicProfile } from "@/lib/types";

export function editProfile(profile: MusicProfile) {
  saveDraft({
    artists: profile.artists,
    tracks: profile.tracks,
    genres: profile.genres,
    wrappedYear: profile.wrappedYear,
    warnings: [],
    origin: "manual",
    screenshotCount: 0,
    createdAt: new Date().toISOString(),
  });
}

export function NoProfile({ what = "your Music DNA" }: { what?: string }) {
  return (
    <div className="panel mx-auto max-w-xl p-10 text-center">
      <p className="display text-3xl">No profile yet</p>
      <p className="mt-3 text-mist-300">Upload your Wrapped (or type in your music) to see {what}.</p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/upload" className="btn btn-primary">Upload Wrapped</Link>
        <Link href="/review?start=manual" className="btn btn-ghost">Enter manually</Link>
      </div>
    </div>
  );
}

export function DnaClient() {
  const router = useRouter();
  const [profile] = useProfile();

  if (profile === undefined) return <div className="h-96 animate-pulse rounded-[1.75rem] bg-ink-900" aria-busy="true" />;
  if (profile === null) return <NoProfile />;

  const dna = generateMusicDna(profile);
  const artists = [...profile.artists].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
  const tracks = [...profile.tracks].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));

  return (
    <div className="space-y-6">
      {/* Identity card */}
      <section className="panel relative overflow-hidden p-6 sm:p-10">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-50 blur-3xl" style={{ background: `radial-gradient(closest-side, ${dna.palette[0]}, transparent)` }} />
          <div className="absolute -bottom-32 left-10 h-96 w-96 rounded-full opacity-40 blur-3xl" style={{ background: `radial-gradient(closest-side, ${dna.palette[1] ?? "#9B5CFF"}, transparent)` }} />
        </div>
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar seed={profile.displayName + dna.archetype} size={44} />
              <div>
                <p className="font-semibold">{profile.displayName}</p>
                <p className="text-xs text-mist-400">{profile.wrappedYear ? `Wrapped ${profile.wrappedYear}` : "Music DNA"}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  editProfile(profile);
                  router.push("/review");
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
            </div>
          </div>
          <p className="eyebrow mt-10">Your archetype</p>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="display mt-3 text-[clamp(2.8rem,9vw,7rem)]"
          >
            {dna.archetype.split(" ").slice(0, -1).join(" ")} <span className="editorial" style={{ color: dna.palette[0] }}>{dna.archetype.split(" ").slice(-1)}</span>
          </motion.h2>
          <p className="mt-4 max-w-2xl text-lg text-mist-300">{dna.description}</p>
          <DnaStrand values={dna.fingerprint} palette={dna.palette} className="mt-8 h-32 sm:h-40" />
          {dna.traits.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {dna.traits.map((t) => (
                <span key={t} className="chip border-white/20">{t}</span>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Top artists */}
        <section className="panel p-6 sm:p-8 lg:col-span-2">
          <p className="eyebrow">Top artists</p>
          {artists.length === 0 ? (
            <p className="mt-4 text-mist-400">No artists added.</p>
          ) : (
            <ol className="mt-4 divide-y divide-white/5">
              {artists.slice(0, 10).map((a, i) => (
                <motion.li key={a.name} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }} className="flex items-baseline gap-5 py-3">
                  <span className="num w-10 text-3xl text-mist-400">{String(a.rank ?? i + 1).padStart(2, "0")}</span>
                  <span className={`display ${i === 0 ? "text-4xl text-lime sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{a.name}</span>
                </motion.li>
              ))}
            </ol>
          )}
        </section>

        {/* Genre families */}
        <section className="panel p-6 sm:p-8">
          <p className="eyebrow">Genre families</p>
          {dna.families.length === 0 ? (
            <p className="mt-4 text-sm text-mist-400">Add genres on the review screen to see your genre mix and unlock the Unlikely Twin.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {dna.families.map((f) => (
                <div key={f.family}>
                  <div className="flex justify-between text-sm">
                    <span>{f.label}</span>
                    <span className="num text-mist-300">{Math.round(f.share * 100)}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full rounded-full" style={{ background: f.color }} initial={{ width: 0 }} animate={{ width: `${f.share * 100}%` }} transition={{ duration: 1, ease: "easeOut" }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          {profile.genres.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {profile.genres.map((g) => (
                <span key={g.name} className="chip border-cyan/30 text-cyan">{g.name}</span>
              ))}
            </div>
          )}
        </section>

        {/* Top songs */}
        <section className="panel p-6 sm:p-8 lg:col-span-2">
          <p className="eyebrow">Top songs</p>
          {tracks.length === 0 ? (
            <p className="mt-4 text-mist-400">No songs added.</p>
          ) : (
            <ol className="mt-4 grid gap-x-8 sm:grid-cols-2">
              {tracks.slice(0, 10).map((t, i) => (
                <li key={`${t.title}-${i}`} className="flex items-baseline gap-4 border-b border-white/5 py-3">
                  <span className="num w-7 text-xl text-mist-400">{t.rank ?? i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{t.title}</span>
                    {t.artist && <span className="block truncate text-sm text-mist-400">{t.artist}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Patterns */}
        <section className="panel p-6 sm:p-8">
          <p className="eyebrow">Listening patterns</p>
          {dna.patterns.length === 0 ? (
            <p className="mt-4 text-sm text-mist-400">Add more artists and songs to reveal patterns.</p>
          ) : (
            <ul className="mt-5 space-y-5">
              {dna.patterns.map((p) => (
                <li key={p.label}>
                  <p className="text-xs uppercase tracking-[0.16em] text-mist-400">{p.label}</p>
                  <p className="display mt-1 truncate text-2xl text-lime">{p.value}</p>
                  <p className="text-sm text-mist-300">{p.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="display text-3xl">Ready to meet your twin?</p>
          <p className="mt-1 text-mist-300">We&apos;ll compare your DNA with real community members (if any have opted in) and with demo profiles.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/dashboard" className="btn btn-ghost">
            <Users className="h-4 w-4" /> Join community
          </Link>
          <Link href="/results" className="btn btn-primary">
            Find my twin <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
