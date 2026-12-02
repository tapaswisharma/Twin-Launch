/**
 * Twin Finder compatibility engine.
 *
 * Deterministic: the same two profiles always produce the same result.
 * No randomness, no network calls, no external services.
 *
 * Score = weighted average of Jaccard similarities
 *   J(A,B) = |A ∩ B| / |A ∪ B|
 * for artists (50%), tracks (30%) and genres (20%). Weights are re-normalised
 * over the categories that BOTH profiles actually contain, so an empty
 * category never drags a score down or inflates it.
 */
import type { CandidateProfile, Category, MusicProfile, RankedName, Track } from "../types";
import { cosineSimilarity, familyVector, FAMILY_LABELS, genreFamilies, type GenreFamily } from "./genres";
import { dedupeByKey, normalizeArtist, normalizeGenre, normalizeTrackTitle } from "./normalize";

export const DEFAULT_WEIGHTS: Record<Category, number> = {
  artists: 0.5,
  tracks: 0.3,
  genres: 0.2,
};

type ProfileLike = Pick<MusicProfile, "artists" | "tracks" | "genres">;

export interface CategoryScore {
  category: Category;
  /** Jaccard similarity in [0,1], or null when either side has no entries. */
  jaccard: number | null;
  intersection: number;
  union: number;
  /** Weight actually applied after re-normalisation (0 if category unavailable). */
  appliedWeight: number;
}

export interface CompatibilityResult {
  /** 0-100 integer, or null when the profiles share no comparable categories. */
  score: number | null;
  /** Unrounded 0-1 score, useful for sorting. */
  rawScore: number | null;
  categories: CategoryScore[];
  sharedArtists: string[];
  sharedTracks: Track[];
  sharedGenres: string[];
  /** Entries only the first profile (you) has. */
  uniqueArtistsA: string[];
  uniqueTracksA: Track[];
  /** Entries only the second profile (the match) has. */
  uniqueArtistsB: string[];
  uniqueTracksB: Track[];
  uniqueGenresB: string[];
  /** Cosine similarity of broad genre families, or null if either side has no recognised genres. */
  familySimilarity: number | null;
  sharedFamilies: GenreFamily[];
  tier: CompatibilityTier;
  explanation: string[];
}

export type CompatibilityTier = "twin" | "kindred" | "overlap" | "distant" | "unknown";

export const TIER_LABELS: Record<CompatibilityTier, string> = {
  twin: "Musical twins",
  kindred: "Kindred ears",
  overlap: "Overlapping orbits",
  distant: "Different worlds",
  unknown: "Not enough data",
};

export function tierFor(score: number | null): CompatibilityTier {
  if (score === null) return "unknown";
  if (score >= 45) return "twin";
  if (score >= 25) return "kindred";
  if (score >= 10) return "overlap";
  return "distant";
}

/** Clean, de-duplicated copy of a profile's lists. */
export function cleanProfile<T extends ProfileLike>(p: T): T {
  return {
    ...p,
    artists: dedupeByKey(
      p.artists.filter((a) => a.name.trim()),
      (a) => normalizeArtist(a.name),
    ),
    tracks: dedupeByKey(
      p.tracks.filter((t) => t.title.trim()),
      (t) => `${normalizeTrackTitle(t.title)}|${t.artist ? normalizeArtist(t.artist) : ""}`,
    ),
    genres: dedupeByKey(
      p.genres.filter((g) => g.name.trim()),
      (g) => normalizeGenre(g.name),
    ),
  };
}

export function jaccard(intersection: number, union: number): number | null {
  if (union === 0) return null;
  return intersection / union;
}

/** Set-based Jaccard over normalised keys. Returns shared display names (from A). */
function compareNames(a: RankedName[], b: RankedName[], norm: (s: string) => string) {
  const aKeys = new Map<string, string>();
  for (const x of a) {
    const k = norm(x.name);
    if (k && !aKeys.has(k)) aKeys.set(k, x.name.trim());
  }
  const bKeys = new Map<string, string>();
  for (const x of b) {
    const k = norm(x.name);
    if (k && !bKeys.has(k)) bKeys.set(k, x.name.trim());
  }
  const shared: string[] = [];
  const uniqueA: string[] = [];
  for (const [k, name] of aKeys) (bKeys.has(k) ? shared : uniqueA).push(name);
  const uniqueB: string[] = [];
  for (const [k, name] of bKeys) if (!aKeys.has(k)) uniqueB.push(name);
  const union = aKeys.size + bKeys.size - shared.length;
  return { shared, uniqueA, uniqueB, intersection: shared.length, union, sizeA: aKeys.size, sizeB: bKeys.size };
}

/**
 * Tracks match when their normalised titles are equal AND their artists are
 * compatible (equal, or at least one side has no artist recorded).
 */
function compareTracks(a: Track[], b: Track[]) {
  const dedupe = (list: Track[]) =>
    dedupeByKey(list, (t) => `${normalizeTrackTitle(t.title)}|${t.artist ? normalizeArtist(t.artist) : ""}`).filter(
      (t) => normalizeTrackTitle(t.title),
    );
  const A = dedupe(a);
  const B = dedupe(b);
  const usedB = new Set<number>();
  const shared: Track[] = [];
  const uniqueA: Track[] = [];
  for (const ta of A) {
    const titleA = normalizeTrackTitle(ta.title);
    const artistA = ta.artist ? normalizeArtist(ta.artist) : "";
    const idx = B.findIndex((tb, i) => {
      if (usedB.has(i)) return false;
      if (normalizeTrackTitle(tb.title) !== titleA) return false;
      const artistB = tb.artist ? normalizeArtist(tb.artist) : "";
      return !artistA || !artistB || artistA === artistB;
    });
    if (idx >= 0) {
      usedB.add(idx);
      shared.push({ title: ta.title.trim(), artist: ta.artist?.trim() || B[idx].artist?.trim() || undefined });
    } else {
      uniqueA.push(ta);
    }
  }
  const uniqueB = B.filter((_, i) => !usedB.has(i));
  const union = A.length + B.length - shared.length;
  return { shared, uniqueA, uniqueB, intersection: shared.length, union, sizeA: A.length, sizeB: B.length };
}

function listFormat(items: string[], max = 3): string {
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  if (shown.length === 0) return "";
  if (shown.length === 1) return shown[0] + (rest > 0 ? ` and ${rest} more` : "");
  if (rest > 0) return `${shown.join(", ")} and ${rest} more`;
  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

export function computeCompatibility(
  you: ProfileLike,
  them: ProfileLike,
  weights: Record<Category, number> = DEFAULT_WEIGHTS,
): CompatibilityResult {
  const artists = compareNames(you.artists, them.artists, normalizeArtist);
  const tracks = compareTracks(you.tracks, them.tracks);
  const genres = compareNames(you.genres, them.genres, normalizeGenre);

  const raw: Array<{ category: Category; intersection: number; union: number; available: boolean }> = [
    { category: "artists", intersection: artists.intersection, union: artists.union, available: artists.sizeA > 0 && artists.sizeB > 0 },
    { category: "tracks", intersection: tracks.intersection, union: tracks.union, available: tracks.sizeA > 0 && tracks.sizeB > 0 },
    { category: "genres", intersection: genres.intersection, union: genres.union, available: genres.sizeA > 0 && genres.sizeB > 0 },
  ];

  const totalWeight = raw.reduce((sum, c) => sum + (c.available ? weights[c.category] : 0), 0);
  const categories: CategoryScore[] = raw.map((c) => ({
    category: c.category,
    jaccard: c.available ? jaccard(c.intersection, c.union) : null,
    intersection: c.intersection,
    union: c.union,
    appliedWeight: c.available && totalWeight > 0 ? weights[c.category] / totalWeight : 0,
  }));

  const rawScore =
    totalWeight > 0 ? categories.reduce((sum, c) => sum + (c.jaccard ?? 0) * c.appliedWeight, 0) : null;
  const score = rawScore === null ? null : Math.round(rawScore * 100);

  const famA = familyVector(you.genres.map((g) => g.name));
  const famB = familyVector(them.genres.map((g) => g.name));
  const familySimilarity = cosineSimilarity(famA, famB);
  const sharedFamilies = [...famA.keys()].filter((f) => famB.has(f));

  const tier = tierFor(score);
  const explanation = explain({
    score,
    categories,
    sharedArtists: artists.shared,
    sharedTracks: tracks.shared,
    sharedGenres: genres.shared,
    sharedFamilies,
  });

  return {
    score,
    rawScore,
    categories,
    sharedArtists: artists.shared,
    sharedTracks: tracks.shared,
    sharedGenres: genres.shared,
    uniqueArtistsA: artists.uniqueA,
    uniqueTracksA: tracks.uniqueA,
    uniqueArtistsB: artists.uniqueB,
    uniqueTracksB: tracks.uniqueB,
    uniqueGenresB: genres.uniqueB,
    familySimilarity,
    sharedFamilies,
    tier,
    explanation,
  };
}

function explain(input: {
  score: number | null;
  categories: CategoryScore[];
  sharedArtists: string[];
  sharedTracks: Track[];
  sharedGenres: string[];
  sharedFamilies: GenreFamily[];
}): string[] {
  const lines: string[] = [];
  if (input.score === null) {
    lines.push(
      "There isn't enough overlapping information to compare these profiles yet. Add artists, songs or genres to get a score.",
    );
    return lines;
  }
  const cat = (c: Category) => input.categories.find((x) => x.category === c)!;
  if (input.sharedArtists.length > 0) {
    lines.push(
      `You share ${input.sharedArtists.length} artist${input.sharedArtists.length === 1 ? "" : "s"}: ${listFormat(input.sharedArtists)}.`,
    );
  } else if (cat("artists").jaccard !== null) {
    lines.push("You don't share any top artists.");
  }
  if (input.sharedTracks.length > 0) {
    lines.push(
      `${input.sharedTracks.length} of the same song${input.sharedTracks.length === 1 ? " is" : "s are"} in both of your top lists, including “${input.sharedTracks[0].title}”.`,
    );
  }
  if (input.sharedGenres.length > 0) {
    lines.push(`Your genres overlap on ${listFormat(input.sharedGenres)}.`);
  } else if (input.sharedFamilies.length > 0) {
    lines.push(
      `Different genre names, but both of you lean towards ${listFormat(input.sharedFamilies.map((f) => FAMILY_LABELS[f].toLowerCase()), 2)}.`,
    );
  }
  const used = input.categories.filter((c) => c.appliedWeight > 0);
  const missing = input.categories.filter((c) => c.appliedWeight === 0).map((c) => c.category);
  if (missing.length > 0 && used.length > 0) {
    lines.push(
      `Score is based on ${used.map((c) => c.category).join(" and ")} only, because ${missing.join(" and ")} ${missing.length === 1 ? "wasn't" : "weren't"} available for both profiles.`,
    );
  }
  return lines;
}

export interface RankedMatch<C extends CandidateProfile = CandidateProfile> {
  candidate: C;
  result: CompatibilityResult;
}

/**
 * Rank candidates by compatibility. Ties are broken by number of shared
 * artists, then by candidate id, so ordering is fully deterministic.
 */
export function rankMatches<C extends CandidateProfile>(you: ProfileLike, candidates: C[]): RankedMatch<C>[] {
  return candidates
    .map((candidate) => ({ candidate, result: computeCompatibility(you, candidate) }))
    .filter((m) => m.result.score !== null)
    .sort(
      (a, b) =>
        (b.result.rawScore ?? 0) - (a.result.rawScore ?? 0) ||
        b.result.sharedArtists.length - a.result.sharedArtists.length ||
        a.candidate.id.localeCompare(b.candidate.id),
    );
}

/* ------------------------------------------------------------------ */
/* The Unlikely Twin                                                   */
/* ------------------------------------------------------------------ */

/** Criteria, exported so the UI can explain them in plain language. */
export const UNLIKELY_TWIN_CRITERIA = {
  /** A real musical connection: at least this many exact genres in common. */
  minSharedGenres: 1,
  /** ...and broad genre families at least this similar (cosine similarity). */
  minFamilySimilarity: 0.5,
  /** Different top artists: at most this share of artists in common (Jaccard). */
  maxArtistJaccard: 0.15,
  /** Different top songs: at most this share of songs in common (Jaccard). */
  maxTrackJaccard: 0.15,
  /** They must have at least this many artists you don't, so there is something to discover. */
  minNewArtists: 3,
};

export interface UnlikelyTwin<C extends CandidateProfile = CandidateProfile> extends RankedMatch<C> {
  artistJaccard: number;
  /** null when one side has no songs */
  trackJaccard: number | null;
  genreJaccard: number;
  familySimilarity: number;
  /** 0-1: how strong the genre connection is (shared genres + family similarity). */
  connectionStrength: number;
  artistsToExplore: string[];
  /** Plain-language reasons this person qualifies, derived from the numbers. */
  why: string[];
}

export type UnlikelyTwinOutcome<C extends CandidateProfile = CandidateProfile> =
  | { found: true; twin: UnlikelyTwin<C> }
  | { found: false; reason: string; suggestion: string };

const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Finds someone who shares your genres (a real musical connection) but listens
 * to different top artists and songs. The normal compatibility score is left
 * untouched; this only selects and explains. Never forces a label: returns a
 * friendly reason when nobody qualifies.
 *
 * Optionally pass `excludeId` (e.g. your best overall twin) so the Unlikely
 * Twin is always a different person.
 */
export function findUnlikelyTwin<C extends CandidateProfile>(
  you: ProfileLike,
  candidates: C[],
  options: { excludeId?: string } = {},
): UnlikelyTwinOutcome<C> {
  const c = UNLIKELY_TWIN_CRITERIA;
  if (you.genres.filter((g) => g.name.trim()).length === 0) {
    return {
      found: false,
      reason: "Your Unlikely Twin is found through shared genres, and your profile doesn't have any genres yet.",
      suggestion: "Add a few genres on the review screen to unlock it.",
    };
  }
  if (you.artists.length === 0) {
    return {
      found: false,
      reason: "We look for someone with different artists from yours, but your profile has no artists yet.",
      suggestion: "Add your top artists on the review screen.",
    };
  }
  const qualifying: UnlikelyTwin<C>[] = [];
  for (const candidate of candidates) {
    if (candidate.id === options.excludeId) continue;
    const result = computeCompatibility(you, candidate);
    const cat = (k: Category) => result.categories.find((x) => x.category === k)!;
    const artistJ = cat("artists").jaccard;
    const trackJ = cat("tracks").jaccard;
    const genreJ = cat("genres").jaccard;
    if (artistJ === null || genreJ === null || result.familySimilarity === null) continue;
    if (result.sharedGenres.length < c.minSharedGenres) continue; // needs a real connection
    if (result.familySimilarity < c.minFamilySimilarity) continue;
    if (artistJ > c.maxArtistJaccard) continue;
    if (trackJ !== null && trackJ > c.maxTrackJaccard) continue;
    if (result.uniqueArtistsB.length < c.minNewArtists) continue;

    const connectionStrength = 0.6 * genreJ + 0.4 * result.familySimilarity;
    const why: string[] = [];
    why.push(
      `You both list ${listFormat(result.sharedGenres)} - ${result.sharedGenres.length === 1 ? "a genre" : "genres"} you have in common.`,
    );
    why.push(`Your broader genre mix is ${pct(result.familySimilarity)} alike.`);
    why.push(
      result.sharedArtists.length === 0
        ? "But you don't share a single top artist."
        : `But only ${result.sharedArtists.length} of your combined artists overlap (${pct(artistJ)}).`,
    );
    if (trackJ !== null) {
      why.push(result.sharedTracks.length === 0 ? "And none of the same top songs." : `And just ${result.sharedTracks.length} song in common.`);
    }
    why.push(`They could introduce you to ${listFormat(result.uniqueArtistsB, 2)}.`);

    qualifying.push({
      candidate,
      result,
      artistJaccard: artistJ,
      trackJaccard: trackJ,
      genreJaccard: genreJ,
      familySimilarity: result.familySimilarity,
      connectionStrength,
      artistsToExplore: result.uniqueArtistsB.slice(0, 6),
      why,
    });
  }
  if (qualifying.length === 0) {
    return {
      found: false,
      reason:
        "Right now nobody shares your genres while listening to clearly different artists and songs, so we haven't picked an Unlikely Twin. We'd rather show nothing than a match without a real connection.",
      suggestion: "Adding more genres to your profile gives us more to connect on. As more people join, check back.",
    };
  }
  // Strongest genre connection first; then the most different artists; then a stable id order.
  qualifying.sort(
    (a, b) =>
      b.connectionStrength - a.connectionStrength ||
      b.result.sharedGenres.length - a.result.sharedGenres.length ||
      a.artistJaccard - b.artistJaccard ||
      a.candidate.id.localeCompare(b.candidate.id),
  );
  return { found: true, twin: qualifying[0] };
}

export { genreFamilies };
