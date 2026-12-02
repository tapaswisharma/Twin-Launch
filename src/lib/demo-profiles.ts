/**
 * FICTIONAL demo profiles.
 *
 * These are NOT real users. They exist so the matching experience works
 * before the community has members, and they are always labelled "DEMO"
 * in the interface and on share cards.
 */
import type { CandidateProfile } from "./types";

type Seed = Omit<CandidateProfile, "source" | "artists" | "tracks" | "genres"> & {
  artists: string[];
  tracks: Array<[string, string]>;
  genres: string[];
};

const seeds: Seed[] = [
  {
    id: "demo-velvet-hour",
    displayName: "Velvet Hour",
    hue: 280,
    wrappedYear: 2025,
    blurb: "Late-night R&B and slow-burn soul.",
    artists: ["SZA", "Frank Ocean", "Daniel Caesar", "Brent Faiyaz", "Kali Uchis", "Steve Lacy", "Jorja Smith"],
    tracks: [["Saturn", "SZA"], ["Pink + White", "Frank Ocean"], ["Best Part", "Daniel Caesar"], ["Dead Man Walking", "Brent Faiyaz"], ["Telepatía", "Kali Uchis"], ["Bad Habit", "Steve Lacy"]],
    genres: ["R&B", "Alternative R&B", "Neo soul", "Pop"],
  },
  {
    id: "demo-glitter-riot",
    displayName: "Glitter Riot",
    hue: 320,
    wrappedYear: 2025,
    blurb: "Big choruses, bigger feelings.",
    artists: ["Sabrina Carpenter", "Chappell Roan", "Olivia Rodrigo", "Taylor Swift", "Charli xcx", "Billie Eilish", "Dua Lipa"],
    tracks: [["Espresso", "Sabrina Carpenter"], ["Good Luck, Babe!", "Chappell Roan"], ["Pink Pony Club", "Chappell Roan"], ["Birds of a Feather", "Billie Eilish"], ["Apple", "Charli xcx"], ["Fortnight", "Taylor Swift"]],
    genres: ["Pop", "Dance pop", "Electropop", "Singer-songwriter"],
  },
  {
    id: "demo-concrete-poet",
    displayName: "Concrete Poet",
    hue: 75,
    wrappedYear: 2025,
    blurb: "Bars first, everything else second.",
    artists: ["Kendrick Lamar", "J. Cole", "Tyler, The Creator", "Travis Scott", "Doechii", "JID", "Drake"],
    tracks: [["Not Like Us", "Kendrick Lamar"], ["luther", "Kendrick Lamar"], ["St. Chroma", "Tyler, The Creator"], ["Anxiety", "Doechii"], ["FE!N", "Travis Scott"], ["Crocodile Tearz", "J. Cole"]],
    genres: ["Hip hop", "Rap", "Conscious hip hop", "Trap"],
  },
  {
    id: "demo-london-low-end",
    displayName: "London Low End",
    hue: 190,
    wrappedYear: 2025,
    blurb: "Grime, drill and UK rap.",
    artists: ["Little Simz", "Dave", "Central Cee", "Stormzy", "Skepta", "Kano", "Ghetts"],
    tracks: [["Gorilla", "Little Simz"], ["Sprinter", "Dave"], ["Band4Band", "Central Cee"], ["Vossi Bop", "Stormzy"], ["Shutdown", "Skepta"]],
    genres: ["UK hip hop", "Grime", "UK drill", "Rap"],
  },
  {
    id: "demo-bedroom-static",
    displayName: "Bedroom Static",
    hue: 170,
    wrappedYear: 2025,
    blurb: "Fuzzy guitars and soft vocals.",
    artists: ["Mitski", "Phoebe Bridgers", "Clairo", "Beabadoobee", "Boygenius", "Mk.gee", "Faye Webster"],
    tracks: [["My Love Mine All Mine", "Mitski"], ["Motion Sickness", "Phoebe Bridgers"], ["Sofia", "Clairo"], ["Glue Song", "Beabadoobee"], ["Kingston", "Faye Webster"]],
    genres: ["Indie", "Bedroom pop", "Indie rock", "Singer-songwriter"],
  },
  {
    id: "demo-warehouse-sunday",
    displayName: "Warehouse Sunday",
    hue: 220,
    wrappedYear: 2025,
    blurb: "4/4 at 128 BPM, always.",
    artists: ["Fred again..", "Four Tet", "Peggy Gou", "Skrillex", "Fisher", "Jamie xx", "Disclosure"],
    tracks: [["leavemealone", "Fred again.."], ["Baby again..", "Fred again.."], ["(It Goes Like) Nanana", "Peggy Gou"], ["Losing It", "Fisher"], ["Baddy On The Floor", "Jamie xx"]],
    genres: ["House", "Electronic", "UK garage", "Techno"],
  },
  {
    id: "demo-fuego-lento",
    displayName: "Fuego Lento",
    hue: 30,
    wrappedYear: 2025,
    blurb: "Reggaeton, corridos and everything in between.",
    artists: ["Bad Bunny", "Karol G", "Peso Pluma", "Feid", "Rauw Alejandro", "Rosalía", "Shakira"],
    tracks: [["DtMF", "Bad Bunny"], ["Si Antes Te Hubiera Conocido", "Karol G"], ["Ella Baila Sola", "Peso Pluma"], ["Classy 101", "Feid"], ["Despechá", "Rosalía"]],
    genres: ["Reggaeton", "Latin", "Urbano latino", "Corridos"],
  },
  {
    id: "demo-prism-district",
    displayName: "Prism District",
    hue: 300,
    wrappedYear: 2025,
    blurb: "Perfectly choreographed playlists.",
    artists: ["NewJeans", "Stray Kids", "BTS", "aespa", "LE SSERAFIM", "ROSÉ", "IVE"],
    tracks: [["APT.", "ROSÉ"], ["Supernova", "aespa"], ["How Sweet", "NewJeans"], ["Chk Chk Boom", "Stray Kids"], ["Easy", "LE SSERAFIM"]],
    genres: ["K-pop", "Pop", "Dance pop"],
  },
  {
    id: "demo-ember-lagos",
    displayName: "Ember Lagos",
    hue: 100,
    wrappedYear: 2025,
    blurb: "Afrobeats and amapiano on loop.",
    artists: ["Burna Boy", "Rema", "Tems", "Wizkid", "Ayra Starr", "Asake", "Tyla"],
    tracks: [["Calm Down", "Rema"], ["Water", "Tyla"], ["Love Me JeJe", "Tems"], ["Rush", "Ayra Starr"], ["Last Last", "Burna Boy"]],
    genres: ["Afrobeats", "Amapiano", "Afropop"],
  },
  {
    id: "demo-monsoon-tapes",
    displayName: "Monsoon Tapes",
    hue: 40,
    wrappedYear: 2025,
    blurb: "Film songs and Punjabi bangers.",
    artists: ["Arijit Singh", "A.R. Rahman", "Diljit Dosanjh", "Shreya Ghoshal", "AP Dhillon", "Anirudh Ravichander", "Karan Aujla"],
    tracks: [["Tum Hi Ho", "Arijit Singh"], ["Kesariya", "Arijit Singh"], ["Brown Munde", "AP Dhillon"], ["Softly", "Karan Aujla"], ["Lover", "Diljit Dosanjh"]],
    genres: ["Bollywood", "Filmi", "Punjabi", "Desi pop"],
  },
  {
    id: "demo-porch-light",
    displayName: "Porch Light",
    hue: 35,
    wrappedYear: 2025,
    blurb: "Pedal steel and long drives.",
    artists: ["Zach Bryan", "Noah Kahan", "Morgan Wallen", "Kacey Musgraves", "Chris Stapleton", "Tyler Childers", "Hozier"],
    tracks: [["Something in the Orange", "Zach Bryan"], ["Stick Season", "Noah Kahan"], ["Tennessee Whiskey", "Chris Stapleton"], ["Too Sweet", "Hozier"]],
    genres: ["Country", "Folk", "Americana", "Singer-songwriter"],
  },
  {
    id: "demo-blue-hour-trio",
    displayName: "Blue Hour Trio",
    hue: 160,
    wrappedYear: 2025,
    blurb: "Vinyl crackle and brushed snares.",
    artists: ["Laufey", "Kamasi Washington", "Norah Jones", "Robert Glasper", "Esperanza Spalding", "Nujabes", "Tom Misch"],
    tracks: [["From The Start", "Laufey"], ["Don't Know Why", "Norah Jones"], ["Aruarian Dance", "Nujabes"], ["Disco Yes", "Tom Misch"]],
    genres: ["Jazz", "Lo-fi", "Soul", "Jazz pop"],
  },
  {
    id: "demo-riff-cathedral",
    displayName: "Riff Cathedral",
    hue: 0,
    wrappedYear: 2025,
    blurb: "Loud, heavy and proud.",
    artists: ["Metallica", "Sleep Token", "Bring Me The Horizon", "Deftones", "Linkin Park", "Spiritbox", "Ghost"],
    tracks: [["The Summoning", "Sleep Token"], ["Change (In the House of Flies)", "Deftones"], ["The Emptiness Machine", "Linkin Park"], ["Enter Sandman", "Metallica"]],
    genres: ["Metal", "Alternative metal", "Metalcore", "Rock"],
  },
  {
    id: "demo-soft-focus",
    displayName: "Soft Focus",
    hue: 260,
    wrappedYear: 2025,
    blurb: "Smooth hooks with a hip-hop backbone.",
    artists: ["Victoria Monét", "Summer Walker", "Tinashe", "GloRilla", "Ari Lennox", "Coco Jones", "Latto"],
    tracks: [["On My Mama", "Victoria Monét"], ["Nasty", "Tinashe"], ["TGIF", "GloRilla"], ["ICU", "Coco Jones"], ["Girls Need Love", "Summer Walker"]],
    genres: ["R&B", "Hip hop", "Pop", "Contemporary R&B"],
  },
  {
    id: "demo-afterglow-indie",
    displayName: "Afterglow FM",
    hue: 200,
    wrappedYear: 2025,
    blurb: "Indie anthems with a pop heart.",
    artists: ["The 1975", "Arctic Monkeys", "Tame Impala", "The Strokes", "Wallows", "Cage The Elephant", "Hozier"],
    tracks: [["Somebody Else", "The 1975"], ["505", "Arctic Monkeys"], ["The Less I Know The Better", "Tame Impala"], ["Are You Bored Yet?", "Wallows"]],
    genres: ["Indie rock", "Alternative", "Psychedelic rock", "Indie pop"],
  },
];

export const DEMO_PROFILES: CandidateProfile[] = seeds.map((s) => ({
  ...s,
  source: "demo",
  artists: s.artists.map((name, i) => ({ name, rank: i + 1 })),
  tracks: s.tracks.map(([title, artist], i) => ({ title, artist, rank: i + 1 })),
  genres: s.genres.map((name, i) => ({ name, rank: i + 1 })),
}));

/** A fictional sample profile a visitor can use to try the app without screenshots. */
export const SAMPLE_USER_PROFILE = {
  displayName: "Sample listener",
  wrappedYear: 2025,
  artists: ["SZA", "Kendrick Lamar", "Frank Ocean", "Doechii", "Tyler, The Creator", "Sabrina Carpenter"].map((name, i) => ({ name, rank: i + 1 })),
  tracks: [
    { title: "luther", artist: "Kendrick Lamar", rank: 1 },
    { title: "Saturn", artist: "SZA", rank: 2 },
    { title: "Espresso", artist: "Sabrina Carpenter", rank: 3 },
    { title: "Anxiety", artist: "Doechii", rank: 4 },
    { title: "Pink + White", artist: "Frank Ocean", rank: 5 },
  ],
  genres: [{ name: "R&B", rank: 1 }, { name: "Hip hop", rank: 2 }, { name: "Pop", rank: 3 }],
};
