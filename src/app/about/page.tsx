import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/prose-page";
import { SITE } from "@/lib/site";
import { DEFAULT_WEIGHTS, UNLIKELY_TWIN_CRITERIA } from "@/lib/matching/engine";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <ProsePage eyebrow="About" title="Built for the" accent="group chat.">
      <p>
        Every December, millions of people post their Wrapped. Twin Finder asks the obvious next question:{" "}
        <strong>who else listens like me?</strong> Upload your screenshots, confirm what we read, and we&apos;ll build
        your Music DNA and find the people whose taste mirrors yours.
      </p>
      <p>
        Twin Finder is an independent, open-source project under the MIT License. It is{" "}
        <strong>not affiliated with, endorsed by or connected to Spotify</strong>. It doesn&apos;t use the Spotify API and
        never asks you to log in to Spotify.
      </p>

      <h2>How matching works</h2>
      <p>
        We compare two profiles with the Jaccard similarity: shared items divided by all distinct items across both
        lists. It&apos;s calculated separately for artists ({DEFAULT_WEIGHTS.artists * 100}%), songs (
        {DEFAULT_WEIGHTS.tracks * 100}%) and genres ({DEFAULT_WEIGHTS.genres * 100}%), then combined. If one of you has no
        songs, for example, the remaining weights are rebalanced so the empty list doesn&apos;t count against you.
      </p>
      <p>
        Before comparing, names are cleaned up: case, accents, punctuation, “The”, “feat.” credits and remaster tags are
        ignored, and common alternate spellings are merged. The same inputs always produce the same score. Nothing is
        random.
      </p>
      <p>
        <strong>The Unlikely Twin</strong> is someone with a real musical connection to you but a different playlist:
        at least {UNLIKELY_TWIN_CRITERIA.minSharedGenres} genre in common and a genre mix at least{" "}
        {UNLIKELY_TWIN_CRITERIA.minFamilySimilarity * 100}% alike, while sharing at most{" "}
        {UNLIKELY_TWIN_CRITERIA.maxArtistJaccard * 100}% of artists and {UNLIKELY_TWIN_CRITERIA.maxTrackJaccard * 100}% of
        songs, with at least {UNLIKELY_TWIN_CRITERIA.minNewArtists} artists you don&apos;t have. It&apos;s never your
        best overall twin, its score is the normal compatibility score, and we explain why they were picked. If nobody
        qualifies, we tell you rather than inventing one.
      </p>

      <h2>Real vs demo</h2>
      <p>
        Real matches come only from members who created an account and explicitly opted in to discovery. Demo matches
        use fictional sample profiles and are always labelled <span className="demo-badge">Demo</span>. We never
        present fictional people as real or invent community numbers.
      </p>

      <h2>Music DNA</h2>
      <p>
        Your archetype, genre families and patterns are generated from templates using only the artists, songs and
        genres you confirmed. No AI model writes about you, and we don&apos;t make claims about your personality.
      </p>

      <h2>Open source</h2>
      <p>
        The code is public. Contributions, bug reports and ideas are welcome on{" "}
        <a href={SITE.githubUrl} target="_blank" rel="noreferrer">GitHub</a>. Read the{" "}
        <Link href="/privacy">privacy page</Link> to see exactly what happens with your data.
      </p>
    </ProsePage>
  );
}
