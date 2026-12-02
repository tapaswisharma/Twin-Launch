import { normalizeGenre } from "./normalize";

/**
 * Broad "genre families" used to compare the overall shape of two music
 * profiles, independent of the exact artists. A genre can belong to more
 * than one family (e.g. "indie pop" -> indie + pop).
 */
export const GENRE_FAMILIES = [
  "pop",
  "hip-hop",
  "r&b-soul",
  "rock",
  "metal-punk",
  "indie-alt",
  "electronic",
  "latin",
  "k-pop-j-pop",
  "country-folk",
  "jazz-blues",
  "classical-score",
  "african",
  "south-asian",
  "chill-lofi",
] as const;

export type GenreFamily = (typeof GENRE_FAMILIES)[number];

export const FAMILY_LABELS: Record<GenreFamily, string> = {
  pop: "Pop",
  "hip-hop": "Hip-hop & rap",
  "r&b-soul": "R&B & soul",
  rock: "Rock",
  "metal-punk": "Metal & punk",
  "indie-alt": "Indie & alternative",
  electronic: "Electronic & dance",
  latin: "Latin",
  "k-pop-j-pop": "K-pop & J-pop",
  "country-folk": "Country & folk",
  "jazz-blues": "Jazz & blues",
  "classical-score": "Classical & soundtrack",
  african: "Afrobeats & African",
  "south-asian": "South Asian",
  "chill-lofi": "Chill, lo-fi & ambient",
};

export const FAMILY_COLORS: Record<GenreFamily, string> = {
  pop: "#FF4FD8",
  "hip-hop": "#D6FF66",
  "r&b-soul": "#B98CFF",
  rock: "#FF7A45",
  "metal-punk": "#FF4560",
  "indie-alt": "#4FF0FF",
  electronic: "#5B8CFF",
  latin: "#FFC34F",
  "k-pop-j-pop": "#FF8FD1",
  "country-folk": "#E8B26A",
  "jazz-blues": "#6AE8C5",
  "classical-score": "#C9D4FF",
  african: "#9BFF6A",
  "south-asian": "#FFB24F",
  "chill-lofi": "#8FB8C9",
};

const RULES: Array<[RegExp, GenreFamily]> = [
  [/\b(k pop|kpop|korean|j pop|jpop|j rock|anime|city pop|c pop|mandopop|cantopop)\b/, "k-pop-j-pop"],
  [/\b(hip hop|rap|trap|drill|grime|boom bap|phonk|crunk|hyphy)\b/, "hip-hop"],
  [/\b(r and b|soul|neo soul|funk|motown|gospel|quiet storm)\b/, "r&b-soul"],
  [/\b(metal|metalcore|deathcore|punk|hardcore|grindcore|screamo|djent|thrash|doom)\b/, "metal-punk"],
  [/\b(indie|alternative|alt|shoegaze|dream pop|bedroom|post punk|math rock|emo|art pop|slowcore)\b/, "indie-alt"],
  [/\b(rock|grunge|garage|britpop|psychedelic|prog|classic rock|surf)\b/, "rock"],
  [/\b(edm|house|techno|trance|dubstep|electro|electronic|electronica|dance|drum and bass|jungle|garage uk|uk garage|hyperpop|synthwave|disco|breakbeat|hardstyle|idm)\b/, "electronic"],
  [/\b(latin|reggaeton|bachata|salsa|cumbia|urbano|corrido|corridos|mariachi|banda|regional mexican|dembow|merengue|bossa nova|mpb|sertanejo|funk carioca|baile funk|tango)\b/, "latin"],
  [/\b(country|folk|americana|bluegrass|singer songwriter|acoustic|celtic)\b/, "country-folk"],
  [/\b(jazz|blues|swing|bebop|big band|bossa)\b/, "jazz-blues"],
  [/\b(classical|orchestra|orchestral|baroque|opera|soundtrack|score|film|video game|piano|chamber|choral|minimalism)\b/, "classical-score"],
  [/\b(afrobeats|afrobeat|afro|amapiano|afropop|highlife|gqom|bongo|azonto|afroswing)\b/, "african"],
  [/\b(bollywood|desi|filmi|punjabi|bhangra|tamil|telugu|hindi|kollywood|tollywood|carnatic|hindustani|sufi|qawwali|indian)\b/, "south-asian"],
  [/\b(lo fi|lofi|ambient|chill|chillhop|downtempo|new age|sleep|study)\b/, "chill-lofi"],
  [/\b(pop|dance pop|teen pop|electropop|synthpop|bubblegum)\b/, "pop"],
];

/** All families a genre name belongs to. Unknown genres map to no family. */
export function genreFamilies(genre: string): GenreFamily[] {
  const g = normalizeGenre(genre);
  const out = new Set<GenreFamily>();
  for (const [re, family] of RULES) {
    if (re.test(g)) out.add(family);
  }
  return [...out];
}

/** A vector of family weights for a list of genres (each genre contributes 1, split across its families). */
export function familyVector(genres: string[]): Map<GenreFamily, number> {
  const v = new Map<GenreFamily, number>();
  for (const genre of genres) {
    const fams = genreFamilies(genre);
    if (fams.length === 0) continue;
    const w = 1 / fams.length;
    for (const f of fams) v.set(f, (v.get(f) ?? 0) + w);
  }
  return v;
}

/** Cosine similarity between two family vectors. Returns null when either side is empty. */
export function cosineSimilarity(
  a: Map<GenreFamily, number>,
  b: Map<GenreFamily, number>,
): number | null {
  if (a.size === 0 || b.size === 0) return null;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, va] of a) {
    na += va * va;
    const vb = b.get(k);
    if (vb) dot += va * vb;
  }
  for (const vb of b.values()) nb += vb * vb;
  if (na === 0 || nb === 0) return null;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Common genre names offered as one-tap suggestions on the review screen. */
export const GENRE_SUGGESTIONS = [
  "Pop",
  "Hip hop",
  "Rap",
  "R&B",
  "Indie",
  "Alternative",
  "Rock",
  "Electronic",
  "House",
  "Dance pop",
  "K-pop",
  "Latin",
  "Reggaeton",
  "Afrobeats",
  "Bollywood",
  "Country",
  "Folk",
  "Jazz",
  "Soul",
  "Metal",
  "Punk",
  "Lo-fi",
  "Classical",
  "Soundtrack",
];

/** Known genre words used by the OCR parser to recognise genre lines. */
export const KNOWN_GENRE_WORDS = [
  "pop", "rap", "hip hop", "hip-hop", "r&b", "rnb", "soul", "indie", "alternative", "rock",
  "electronic", "edm", "house", "techno", "dance", "k-pop", "kpop", "j-pop", "latin",
  "reggaeton", "afrobeats", "amapiano", "bollywood", "country", "folk", "jazz", "blues",
  "metal", "punk", "lo-fi", "lofi", "classical", "soundtrack", "trap", "drill", "funk",
  "disco", "ambient", "emo", "grunge", "shoegaze", "hyperpop", "corridos", "punjabi",
  "filmi", "desi", "gospel", "singer-songwriter", "bedroom", "dream pop", "synthpop",
  "dubstep", "drum and bass", "trance", "garage", "phonk", "bachata", "salsa", "cumbia",
];
