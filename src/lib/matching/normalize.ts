/**
 * Name normalisation used for comparing artists, tracks and genres.
 *
 * Goals:
 *  - case-insensitive, accent-insensitive comparison ("Beyoncé" == "beyonce")
 *  - ignore punctuation and spacing differences ("Jay-Z" == "JAY Z")
 *  - ignore a leading "The" for artists ("The Weeknd" == "Weeknd")
 *  - "&" and "and" are treated the same
 *  - a small alias table for well-known alternative spellings
 */

const ARTIST_ALIASES: Record<string, string> = {
  // key and value are both already-normalised forms
  "jay z": "jayz",
  jayz: "jayz",
  "a ap rocky": "asap rocky",
  "asap rocky": "asap rocky",
  "a$ap rocky": "asap rocky",
  "ty dolla sign": "ty dolla sign",
  "ty dolla ign": "ty dolla sign",
  "ty dolla $ign": "ty dolla sign",
  "ke ha": "kesha",
  "ke$ha": "kesha",
  "kesha": "kesha",
  "p nk": "pink",
  "p!nk": "pink",
  "pink": "pink",
  "ye": "kanye west",
  "kanye west": "kanye west",
  "tyler the creator": "tyler the creator",
  "travis scott": "travis scott",
  "bts": "bts",
  "bangtan boys": "bts",
  "mgk": "machine gun kelly",
  "machine gun kelly": "machine gun kelly",
  "sza": "sza",
  "rosalia": "rosalia",
  "bad bunny": "bad bunny",
  "beyonce": "beyonce",
  "beyonce knowles": "beyonce",
  "ed sheeran": "ed sheeran",
  "edsheeran": "ed sheeran",
};

const GENRE_ALIASES: Record<string, string> = {
  "hiphop": "hip hop",
  "hip hop": "hip hop",
  "rnb": "r and b",
  "r b": "r and b",
  "r and b": "r and b",
  "rhythm and blues": "r and b",
  "kpop": "k pop",
  "k pop": "k pop",
  "jpop": "j pop",
  "j pop": "j pop",
  "lofi": "lo fi",
  "lo fi": "lo fi",
  "edm": "edm",
  "electronic dance music": "edm",
  "dnb": "drum and bass",
  "drum n bass": "drum and bass",
  "drum and bass": "drum and bass",
  "alt rock": "alternative rock",
  "alternative rock": "alternative rock",
  "alt pop": "alternative pop",
  "alternative pop": "alternative pop",
};

/** Lower-case, strip accents, unify "&"/"and", strip punctuation, collapse whitespace. */
export function baseNormalize(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’'`´]/g, "")
    .replace(/[^\p{L}\p{N}$!]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSymbols(s: string): string {
  return s.replace(/[$!]/g, " ").replace(/\s+/g, " ").trim();
}

export function normalizeArtist(input: string): string {
  let s = baseNormalize(input);
  if (ARTIST_ALIASES[s]) return ARTIST_ALIASES[s];
  s = stripSymbols(s);
  if (ARTIST_ALIASES[s]) return ARTIST_ALIASES[s];
  s = s.replace(/^the /, "");
  if (ARTIST_ALIASES[s]) return ARTIST_ALIASES[s];
  return s;
}

/**
 * Track titles: drop featured-artist credits, "(with X)", remaster / version
 * suffixes and anything after " - " (e.g. "Song - Live at ...").
 */
export function normalizeTrackTitle(input: string): string {
  let s = input;
  s = s.replace(/\s*[([](feat\.?|ft\.?|featuring|with)\s[^)\]]*[)\]]/gi, "");
  s = s.replace(/\s+(feat\.?|ft\.?|featuring)\s.*$/i, "");
  s = s.replace(/\s+-\s+.*(remaster|version|edit|mix|live|mono|stereo|from|radio).*$/i, "");
  s = s.replace(/\s*[([][^)\]]*(remaster|version|edit|live|mono|stereo|sped up|slowed)[^)\]]*[)\]]/gi, "");
  return stripSymbols(baseNormalize(s));
}

export function normalizeGenre(input: string): string {
  const s = stripSymbols(baseNormalize(input));
  const compact = s.replace(/ /g, "");
  return GENRE_ALIASES[s] ?? GENRE_ALIASES[compact] ?? s;
}

/** Remove empty values and duplicates (by normalised key), keeping the best (lowest) rank. */
export function dedupeByKey<T extends { rank?: number }>(
  items: T[],
  key: (item: T) => string,
): T[] {
  const seen = new Map<string, T>();
  const order: string[] = [];
  for (const item of items) {
    const k = key(item);
    if (!k) continue;
    const existing = seen.get(k);
    if (!existing) {
      seen.set(k, item);
      order.push(k);
    } else if (item.rank !== undefined && (existing.rank === undefined || item.rank < existing.rank)) {
      seen.set(k, { ...existing, rank: item.rank });
    }
  }
  return order.map((k) => seen.get(k)!);
}
