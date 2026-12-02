/** A ranked artist or genre entry. `rank` is only set when it was readable or entered. */
export interface RankedName {
  name: string;
  rank?: number;
}

export interface Track {
  title: string;
  artist?: string;
  rank?: number;
}

/** The music information a person confirms on the review screen. */
export interface MusicProfile {
  displayName: string;
  wrappedYear: number | null;
  artists: RankedName[];
  tracks: Track[];
  genres: RankedName[];
  confirmedAt?: string;
}

/** A profile someone could be matched against (demo or community). */
export interface CandidateProfile {
  /** Public identifier. Never a private user id. */
  id: string;
  displayName: string;
  /** "demo" profiles are fictional; "community" profiles are real opted-in users. */
  source: "demo" | "community";
  wrappedYear: number | null;
  artists: RankedName[];
  tracks: Track[];
  genres: RankedName[];
  /** Optional short description, only used for fictional demo profiles. */
  blurb?: string;
  /** Hue (0-360) used to render the abstract avatar. */
  hue?: number;
}

export type Category = "artists" | "tracks" | "genres";
