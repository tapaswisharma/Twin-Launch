/**
 * Turns raw OCR text from Wrapped-style screenshots into artists, songs and
 * genres. Pure function: no browser APIs, fully unit-tested.
 *
 * It never invents entries. Anything it is unsure about is flagged
 * `uncertain` so the review screen can highlight it.
 */
import { dedupeByKey, normalizeArtist, normalizeGenre, normalizeTrackTitle } from "../matching/normalize";
import { KNOWN_GENRE_WORDS } from "../matching/genres";

export interface ParsedName {
  name: string;
  rank?: number;
  uncertain?: boolean;
}
export interface ParsedTrack {
  title: string;
  artist?: string;
  rank?: number;
  uncertain?: boolean;
}
export interface ParseResult {
  artists: ParsedName[];
  tracks: ParsedTrack[];
  genres: ParsedName[];
  wrappedYear: number | null;
  /** Human-readable notes, e.g. "No section headings found". */
  warnings: string[];
}
export interface OcrLine {
  text: string;
  /** Tesseract confidence 0-100, if known. */
  confidence?: number;
}

type Section = "artists" | "tracks" | "genres" | "dual" | "ignore" | null;

const JUNK_LEADING = /^[\s|»«•·*~_=+:;,'"`^°¦>®©™\-–—]+/;
const JUNK_TRAILING = /[\s|»«•·*~_=+:;,'"`^°¦<>®©™\-–—]+$/;

const IGNORE_PATTERNS = [
  /minutes?\s+listened/i,
  /^\s*[\d,.\s]+\s*(min(ute)?s?)?\s*$/i,
  /spotify/i,
  /^#?\s*wrapped\b/i,
  /\bwrapped\s*20\d\d\b/i,
  /^share\b/i,
  /^(see all|view all|show all|play|pause|save|next)$/i,
  /https?:|www\.|\.com\b/i,
  /^(top\s*\d+%|you were|you're in the top|listeners?)\b/i,
  /\bstreams?\b|\bplays?\b/i,
];

const HEADER_ARTISTS = /\btop\s*artists?\b|\byour\s+top\s+artists?\b|\bartists?\s+you\b/i;
const HEADER_TRACKS = /\btop\s*(songs?|tracks?)\b|\byour\s+top\s+(songs?|tracks?)\b/i;
const HEADER_GENRES = /\btop\s*genres?\b|\byour\s+top\s+genres?\b|^genres?\b/i;
const HEADER_IGNORE = /\b(minutes?\s+listened|top\s+podcasts?|audiobooks?|listening\s+age|your\s+aura|top\s+albums?)\b/i;

const RANKED = /^(?:#|no\.?\s*)?(\d{1,2})\s*[.)\]:\-]?\s+(.+)$/i;
const RANKED_OCR_ONE = /^[lI|!]\s*[.)]?\s+(.+)$/; // "1" frequently OCRs as l, I or |
const DUAL = /^(?:#)?(\d{1,2})\s*[.)]?\s+(.+?)\s+(?:#)?(\d{1,2})\s*[.)]?\s+(.+)$/;
const TRACK_SPLIT = /\s+(?:[·•|—–]|-)\s+/;

export function cleanLine(raw: string): string {
  return raw
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ")
    .replace(JUNK_LEADING, "")
    .replace(JUNK_TRAILING, "")
    .trim();
}

/** Does this look like a real name, not OCR noise? */
export function isPlausibleName(s: string): boolean {
  const t = s.trim();
  if (t.length < 2 || t.length > 80) return false;
  const letters = (t.match(/\p{L}/gu) ?? []).length;
  const digits = (t.match(/\p{N}/gu) ?? []).length;
  if (letters === 0) return false;
  if (t.length <= 2) return /^[\p{Lu}\p{N}]+$/u.test(t) && letters >= 1; // e.g. "U2", "IU"
  if (letters < 2) return false;
  // punctuation that legitimately appears in names (R&B, P!nk, Fred again.., A$AP) is not noise
  const allowed = (t.match(/[&.,'’!?\-+$()/:]/g) ?? []).length;
  const symbols = t.length - letters - digits - allowed - (t.match(/\s/g) ?? []).length;
  if (symbols / t.length > 0.3) return false;
  if ((letters + digits) / t.replace(/\s/g, "").length < 0.6) return false;
  // a run of 4+ identical characters is almost always noise
  if (/(.)\1{3,}/.test(t)) return false;
  return true;
}

// Album-art thumbnails often OCR as a short run of "o", "e", "@" etc. before the text.
const ART_NOISE = /^(?:[oO0@©®°•*eEcC]{1,3}|[^\p{L}\p{N}\s]{1,3})\s+(?=\S)/u;

function tidyName(s: string): string {
  return cleanLine(s)
    .replace(/^\d{1,3}(?:[,.]\d{3})+\s+/, "") // a big formatted number, e.g. "48,213 Pop"
    .replace(ART_NOISE, "")
    .replace(/\s+[\d]{1,2}$/, "") // stray trailing rank from a neighbouring column
    .replace(/\s{2,}/g, " ")
    .trim();
}

function isIgnored(line: string): boolean {
  return IGNORE_PATTERNS.some((re) => re.test(line));
}

function detectHeader(line: string): { section: Section; rest: string } | null {
  const a = HEADER_ARTISTS.test(line);
  const t = HEADER_TRACKS.test(line);
  const g = HEADER_GENRES.test(line);
  if (HEADER_IGNORE.test(line) && !a && !t && !g) return { section: "ignore", rest: "" };
  if (a && t) return { section: "dual", rest: "" };
  if (!a && !t && !g) return null;
  const section: Section = a ? "artists" : t ? "tracks" : "genres";
  const re = a ? HEADER_ARTISTS : t ? HEADER_TRACKS : HEADER_GENRES;
  // Text on the same line after the heading, e.g. "Top Genre Pop" or "Your top artist was SZA"
  const m = line.match(re);
  let rest = m ? line.slice((m.index ?? 0) + m[0].length) : "";
  rest = rest.replace(/^\s*(was|were|is|are|:|-)\s*/i, "").trim();
  return { section, rest: cleanLine(rest) };
}

function looksLikeGenre(s: string): boolean {
  const g = normalizeGenre(s);
  if (!g || g.split(" ").length > 4) return false;
  return KNOWN_GENRE_WORDS.some((w) => {
    const k = normalizeGenre(w);
    return g === k || g.split(" ").includes(k) || g.endsWith(` ${k}`) || g.startsWith(`${k} `);
  });
}

function splitTrack(text: string): { title: string; artist?: string } {
  const parts = text.split(TRACK_SPLIT).map((p) => tidyName(p)).filter(Boolean);
  if (parts.length >= 2 && isPlausibleName(parts[0]) && isPlausibleName(parts[parts.length - 1])) {
    return { title: parts.slice(0, -1).join(" - "), artist: parts[parts.length - 1] };
  }
  return { title: tidyName(text) };
}

function detectYear(text: string): number | null {
  const years = [...text.matchAll(/\b(20[12]\d)\b/g)].map((m) => Number(m[1]));
  const valid = years.filter((y) => y >= 2015 && y <= new Date().getFullYear() + 1);
  if (!valid.length) return null;
  const counts = new Map<number, number>();
  for (const y of valid) counts.set(y, (counts.get(y) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

export function parseWrappedText(input: string | OcrLine[]): ParseResult {
  const lines: OcrLine[] =
    typeof input === "string" ? input.split(/\r?\n/).map((text) => ({ text })) : input;
  const fullText = lines.map((l) => l.text).join("\n");

  const artists: ParsedName[] = [];
  const tracks: ParsedTrack[] = [];
  const genres: ParsedName[] = [];
  const unsectioned: ParsedName[] = [];
  const warnings: string[] = [];

  let section: Section = null;
  let sawHeader = false;
  let lastTrack: ParsedTrack | null = null;
  let lastRanked = 0;
  // In a two-column layout OCR may read the columns one after another.
  // When the numbering restarts we assume the second (songs) column began.
  let dualSecondColumn = false;

  for (const { text: raw, confidence } of lines) {
    const line = cleanLine(raw);
    if (!line) continue;
    const lowConf = confidence !== undefined && confidence < 55;

    const header = detectHeader(line);
    if (header) {
      sawHeader = true;
      section = header.section;
      lastTrack = null;
      lastRanked = 0;
      dualSecondColumn = false;
      if (header.rest && section !== "ignore" && section !== "dual") {
        if (section === "genres") {
          for (const g of header.rest.split(/,|\/| and /i).map(tidyName)) {
            if (isPlausibleName(g)) genres.push({ name: g, uncertain: lowConf || undefined });
          }
        } else if (isPlausibleName(header.rest) && !isIgnored(header.rest)) {
          if (section === "artists") artists.push({ name: tidyName(header.rest), uncertain: lowConf || undefined });
          else if (section === "tracks") tracks.push({ ...splitTrack(header.rest), uncertain: lowConf || undefined });
        }
      }
      continue;
    }
    if (section === "ignore") continue;
    if (isIgnored(line)) continue;

    // Two columns side by side: "1 Artist   1 Song"
    if (section === "dual") {
      const d = line.match(DUAL);
      if (d) {
        const r1 = Number(d[1]);
        const r2 = Number(d[3]);
        const a = tidyName(d[2]);
        const t = tidyName(d[4]);
        const uncertain = lowConf || r1 !== r2 || undefined;
        if (isPlausibleName(a)) artists.push({ name: a, rank: r1, uncertain });
        if (isPlausibleName(t)) tracks.push({ ...splitTrack(t), rank: r2, uncertain });
        continue;
      }
      // fall through to single-column handling; treat as artist list but mark uncertain
    }

    let rank: number | undefined;
    let body = line;
    const m = line.match(RANKED);
    if (m && Number(m[1]) >= 1 && Number(m[1]) <= 50) {
      rank = Number(m[1]);
      body = m[2];
    } else if (lastRanked === 0 && section && RANKED_OCR_ONE.test(line)) {
      rank = 1;
      body = line.match(RANKED_OCR_ONE)![1];
    }

    if (rank !== undefined) {
      if (section === "dual" && lastRanked > 0 && rank <= lastRanked) dualSecondColumn = true;
      lastRanked = rank;
      const target: Section = section === "dual" ? (dualSecondColumn ? "tracks" : "artists") : section;
      if (target === "tracks") {
        const t = splitTrack(body);
        if (!isPlausibleName(t.title)) continue;
        lastTrack = { ...t, rank, uncertain: lowConf || undefined };
        tracks.push(lastTrack);
      } else {
        const name = tidyName(body);
        if (!isPlausibleName(name)) continue;
        if (target === "artists") artists.push({ name, rank, uncertain: lowConf || section === "dual" || undefined });
        else if (target === "genres") genres.push({ name, rank, uncertain: lowConf || undefined });
        else unsectioned.push({ name, rank, uncertain: true });
      }
      continue;
    }

    // Unranked lines
    const name = tidyName(line);
    if (!isPlausibleName(name)) continue;
    if (section === "tracks") {
      if (lastTrack && !lastTrack.artist && name.split(" ").length <= 6) {
        lastTrack.artist = name; // the artist line printed under a song title
        lastTrack = null;
      }
      continue;
    }
    if (section === "genres") {
      for (const g of name.split(/,|\//).map(tidyName)) {
        if (isPlausibleName(g) && g.split(" ").length <= 4) genres.push({ name: g, uncertain: lowConf || undefined });
      }
      continue;
    }
    if (section === "artists") {
      // Unnumbered artist names (e.g. a single "top artist" card). Skip sentences.
      if (name.split(" ").length <= 5 && !/[.!?]$/.test(name)) {
        artists.push({ name, uncertain: true });
      }
      continue;
    }
    // No section: only pick up lines that are clearly a genre on their own
    if (looksLikeGenre(name) && name.split(" ").length <= 3) {
      genres.push({ name, uncertain: true });
    }
  }

  if (unsectioned.length) {
    warnings.push(
      "Found a numbered list without a heading. We've added it as artists - move any songs to the Songs list.",
    );
    artists.push(...unsectioned);
  }
  if (!sawHeader) warnings.push("No “Top artists” or “Top songs” heading was detected in this screenshot.");

  return {
    artists: dedupeByKey(artists, (a) => normalizeArtist(a.name)),
    tracks: dedupeTracks(tracks),
    genres: dedupeByKey(genres, (g) => normalizeGenre(g.name)),
    wrappedYear: detectYear(fullText),
    warnings,
  };
}

/** Combine results from several screenshots, removing duplicates. */
/**
 * De-duplicate tracks; a title without an artist is merged into the same
 * title with an artist (the artist is kept, the best rank wins).
 */
export function dedupeTracks<T extends ParsedTrack>(tracks: T[]): T[] {
  const out = dedupeByKey(tracks, (t) => `${normalizeTrackTitle(t.title)}|${t.artist ? normalizeArtist(t.artist) : ""}`);
  return out.filter((t, i) => {
    if (t.artist) return true;
    const title = normalizeTrackTitle(t.title);
    const twin = out.find((o, j) => j !== i && o.artist && normalizeTrackTitle(o.title) === title);
    if (twin && t.rank !== undefined && (twin.rank === undefined || t.rank < twin.rank)) twin.rank = t.rank;
    return !twin;
  });
}

export function mergeParseResults(results: ParseResult[]): ParseResult {
  const years = results.map((r) => r.wrappedYear).filter((y): y is number => y !== null);
  return {
    artists: dedupeByKey(results.flatMap((r) => r.artists), (a) => normalizeArtist(a.name)),
    tracks: dedupeTracks(results.flatMap((r) => r.tracks.map((t) => ({ ...t })))),
    genres: dedupeByKey(results.flatMap((r) => r.genres), (g) => normalizeGenre(g.name)),
    wrappedYear: years.length ? Math.max(...years) : null,
    warnings: [...new Set(results.flatMap((r) => r.warnings))],
  };
}
