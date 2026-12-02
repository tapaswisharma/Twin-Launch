/**
 * Music DNA: a deterministic summary built only from the confirmed profile.
 * No external AI, no personality claims - just patterns found in the lists.
 */
import { familyVector, FAMILY_COLORS, FAMILY_LABELS, type GenreFamily } from "./matching/genres";
import { normalizeArtist } from "./matching/normalize";
import type { MusicProfile } from "./types";

export interface DnaPattern {
  label: string;
  value: string;
  detail: string;
}

export interface MusicDna {
  archetype: string;
  archetypeLine: string;
  description: string;
  families: Array<{ family: GenreFamily; label: string; share: number; color: string }>;
  patterns: DnaPattern[];
  traits: string[];
  /** Stable 0-1 values derived from the profile, used to draw the DNA strand. */
  fingerprint: number[];
  palette: string[];
  counts: { artists: number; tracks: number; genres: number };
}

/** FNV-1a 32-bit hash, deterministic across platforms. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const FAMILY_WORD: Record<GenreFamily, string> = {
  pop: "Neon",
  "hip-hop": "Cipher",
  "r&b-soul": "Velvet",
  rock: "Static",
  "metal-punk": "Voltage",
  "indie-alt": "Echo",
  electronic: "Pulse",
  latin: "Fuego",
  "k-pop-j-pop": "Prism",
  "country-folk": "Dustlight",
  "jazz-blues": "Midnight",
  "classical-score": "Overture",
  african: "Sunrise",
  "south-asian": "Raga",
  "chill-lofi": "Haze",
};

function spreadWord(familyCount: number): { noun: string; line: string } {
  if (familyCount === 0) return { noun: "Signal", line: "Your genre mix is still a mystery - add genres to sharpen your DNA." };
  if (familyCount === 1) return { noun: "Purist", line: "Your listed genres sit inside one musical family." };
  if (familyCount <= 3) return { noun: "Specialist", line: `Your genres span ${familyCount} musical families with a clear centre of gravity.` };
  return { noun: "Explorer", line: `Your genres span ${familyCount} different musical families.` };
}

export function generateMusicDna(profile: MusicProfile): MusicDna {
  const artists = profile.artists.filter((a) => a.name.trim());
  const tracks = profile.tracks.filter((t) => t.title.trim());
  const genres = profile.genres.filter((g) => g.name.trim());

  const fv = familyVector(genres.map((g) => g.name));
  const total = [...fv.values()].reduce((a, b) => a + b, 0);
  const families = [...fv.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([family, w]) => ({ family, label: FAMILY_LABELS[family], share: total ? w / total : 0, color: FAMILY_COLORS[family] }));

  const dominant = families[0]?.family;
  const spread = spreadWord(families.length);
  const archetype = `The ${dominant ? FAMILY_WORD[dominant] : "Open"} ${spread.noun}`;

  // Patterns from the actual lists
  const topArtistKeys = new Set(artists.map((a) => normalizeArtist(a.name)));
  const tracksWithArtist = tracks.filter((t) => t.artist?.trim());
  const loyal = tracksWithArtist.filter((t) => topArtistKeys.has(normalizeArtist(t.artist!)));
  const artistTrackCounts = new Map<string, { name: string; count: number }>();
  for (const t of tracksWithArtist) {
    const k = normalizeArtist(t.artist!);
    const prev = artistTrackCounts.get(k);
    artistTrackCounts.set(k, { name: prev?.name ?? t.artist!.trim(), count: (prev?.count ?? 0) + 1 });
  }
  const repeat = [...artistTrackCounts.values()].filter((x) => x.count > 1).sort((a, b) => b.count - a.count);
  const collabs = tracks.filter((t) => /\b(feat\.?|ft\.?|featuring|with)\b|\s[x×]\s/i.test(`${t.title} ${t.artist ?? ""}`));

  const patterns: DnaPattern[] = [];
  if (artists.length) {
    const top = [...artists].sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))[0];
    patterns.push({ label: "Headliner", value: top.name, detail: top.rank ? `Ranked #${top.rank} in your Wrapped` : "First artist on your list" });
  }
  if (tracksWithArtist.length >= 2) {
    patterns.push({
      label: "Artist loyalty",
      value: `${loyal.length}/${tracksWithArtist.length}`,
      detail: "of your top songs are by one of your top artists",
    });
  }
  if (repeat.length) {
    patterns.push({
      label: "On repeat",
      value: repeat[0].name,
      detail: `appears ${repeat[0].count} times in your top songs`,
    });
  }
  if (families.length) {
    patterns.push({
      label: "Genre spread",
      value: `${families.length} ${families.length === 1 ? "family" : "families"}`,
      detail: families.slice(0, 3).map((f) => f.label).join(" · "),
    });
  }
  if (collabs.length) {
    patterns.push({ label: "Collab radar", value: String(collabs.length), detail: "of your top songs are collaborations" });
  }

  const traits: string[] = [];
  if (families.length >= 4) traits.push("Genre-hopper");
  if (families.length === 1) traits.push("Focused palette");
  if (tracksWithArtist.length >= 3 && loyal.length / tracksWithArtist.length >= 0.6) traits.push("Loyal to the headliners");
  if (tracksWithArtist.length >= 3 && loyal.length / tracksWithArtist.length < 0.3) traits.push("Song-first listener");
  if (collabs.length >= 2) traits.push("Feature-friendly");
  if (repeat.length && repeat[0].count >= 3) traits.push(`${repeat[0].name} devotee`);
  if (dominant) traits.push(`${FAMILY_LABELS[dominant]} at the core`);

  const parts: string[] = [];
  parts.push(
    `Built from ${artists.length} artist${artists.length === 1 ? "" : "s"}, ${tracks.length} song${tracks.length === 1 ? "" : "s"} and ${genres.length} genre${genres.length === 1 ? "" : "s"} you confirmed.`,
  );
  if (artists.length) {
    parts.push(`Your list is led by ${artists.slice(0, 3).map((a) => a.name).join(", ")}.`);
  }
  parts.push(spread.line);
  if (dominant && families.length > 1) {
    parts.push(`${FAMILY_LABELS[dominant]} takes the biggest share at ${Math.round(families[0].share * 100)}%.`);
  }

  // Fingerprint: 48 stable values derived from the names.
  const seed = [...artists.map((a) => a.name), ...tracks.map((t) => t.title), ...genres.map((g) => g.name)]
    .map((s) => s.toLowerCase().trim())
    .join("|");
  const fingerprint = Array.from({ length: 48 }, (_, i) => (hashString(`${seed}#${i}`) % 1000) / 1000);
  const palette = families.length ? families.slice(0, 3).map((f) => f.color) : ["#D6FF66", "#9B5CFF", "#4FF0FF"];

  return {
    archetype,
    archetypeLine: spread.line,
    description: parts.join(" "),
    families,
    patterns,
    traits: traits.slice(0, 4),
    fingerprint,
    palette,
    counts: { artists: artists.length, tracks: tracks.length, genres: genres.length },
  };
}
