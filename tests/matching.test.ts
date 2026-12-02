import { describe, expect, it } from "vitest";
import {
  cleanProfile,
  computeCompatibility,
  findUnlikelyTwin,
  jaccard,
  rankMatches,
  tierFor,
} from "@/lib/matching/engine";
import type { CandidateProfile, MusicProfile } from "@/lib/types";

const p = (
  artists: string[],
  tracks: Array<string | [string, string]> = [],
  genres: string[] = [],
): MusicProfile => ({
  displayName: "test",
  wrappedYear: 2025,
  artists: artists.map((name, i) => ({ name, rank: i + 1 })),
  tracks: tracks.map((t, i) => (Array.isArray(t) ? { title: t[0], artist: t[1], rank: i + 1 } : { title: t, rank: i + 1 })),
  genres: genres.map((name) => ({ name })),
});

const cand = (id: string, base: MusicProfile): CandidateProfile => ({ ...base, id, source: "demo", displayName: id });

describe("jaccard", () => {
  it("computes |A∩B| / |A∪B|", () => {
    expect(jaccard(2, 8)).toBe(0.25);
    expect(jaccard(0, 5)).toBe(0);
  });
  it("returns null for an empty union", () => {
    expect(jaccard(0, 0)).toBeNull();
  });
});

describe("computeCompatibility", () => {
  it("gives 100 for identical profiles", () => {
    const a = p(["SZA", "Frank Ocean"], [["Kill Bill", "SZA"]], ["R&B"]);
    expect(computeCompatibility(a, a).score).toBe(100);
  });

  it("gives 0 for completely different profiles", () => {
    const a = p(["SZA"], ["Kill Bill"], ["R&B"]);
    const b = p(["Metallica"], ["One"], ["Metal"]);
    expect(computeCompatibility(a, b).score).toBe(0);
  });

  it("applies the 50/30/20 weights to Jaccard similarities", () => {
    // artists: {A,B,C} vs {A,B,D} -> 2/4 = 0.5
    // tracks: {x} vs {x,y} -> 1/2 = 0.5
    // genres: {pop} vs {rock} -> 0
    const a = p(["A", "B", "C"], ["x"], ["pop"]);
    const b = p(["A", "B", "D"], ["x", "y"], ["rock"]);
    const r = computeCompatibility(a, b);
    expect(r.rawScore).toBeCloseTo(0.5 * 0.5 + 0.3 * 0.5 + 0.2 * 0, 10);
    expect(r.score).toBe(40);
  });

  it("re-normalises weights when a category is missing on either side", () => {
    // Only artists available for both -> score equals artist Jaccard.
    const a = p(["A", "B"], ["x"], []);
    const b = p(["A", "C"], [], ["pop"]);
    const r = computeCompatibility(a, b);
    expect(r.categories.find((c) => c.category === "artists")!.appliedWeight).toBe(1);
    expect(r.categories.find((c) => c.category === "tracks")!.jaccard).toBeNull();
    expect(r.score).toBe(Math.round((1 / 3) * 100));
    expect(r.explanation.join(" ")).toMatch(/based on artists only/);
  });

  it("returns a null score for empty / incomplete profiles instead of a fake number", () => {
    const empty = p([], [], []);
    const r = computeCompatibility(empty, p(["A"]));
    expect(r.score).toBeNull();
    expect(r.tier).toBe("unknown");
    expect(r.explanation[0]).toMatch(/isn't enough/);
  });

  it("is case-, accent- and punctuation-insensitive for artists", () => {
    const a = p(["Beyoncé", "JAY-Z", "The Weeknd", "Tyler, The Creator"]);
    const b = p(["beyonce", "Jay Z", "Weeknd", "tyler the creator"]);
    const r = computeCompatibility(a, b);
    expect(r.score).toBe(100);
    expect(r.sharedArtists).toHaveLength(4);
  });

  it("handles alias spellings like A$AP Rocky / ASAP Rocky and Ke$ha / Kesha", () => {
    const r = computeCompatibility(p(["A$AP Rocky", "Ke$ha"]), p(["ASAP Rocky", "Kesha"]));
    expect(r.score).toBe(100);
  });

  it("ignores duplicate entries", () => {
    const a = p(["SZA", "sza", "SZA ", "Drake"]);
    const b = p(["SZA", "Drake"]);
    const r = computeCompatibility(a, b);
    expect(r.score).toBe(100);
    expect(r.sharedArtists).toEqual(["SZA", "Drake"]);
    expect(cleanProfile(a).artists).toHaveLength(2);
  });

  it("matches tracks regardless of feat. credits and remaster suffixes", () => {
    const a = p([], [["Die With A Smile (feat. Bruno Mars)", "Lady Gaga"], ["Heroes - 2017 Remaster", "David Bowie"]]);
    const b = p([], [["Die With A Smile", "Lady Gaga"], ["Heroes", "David Bowie"]]);
    expect(computeCompatibility(a, b).score).toBe(100);
  });

  it("does not match same-titled songs by different artists", () => {
    const a = p([], [["Hello", "Adele"]]);
    const b = p([], [["Hello", "Lionel Richie"]]);
    expect(computeCompatibility(a, b).score).toBe(0);
  });

  it("matches a track when only one side knows the artist", () => {
    const a = p([], [["Espresso", "Sabrina Carpenter"]]);
    const b = p([], ["espresso"]);
    expect(computeCompatibility(a, b).sharedTracks).toHaveLength(1);
  });

  it("treats genre spellings as equal (Hip-Hop / hip hop, R&B / RnB)", () => {
    const r = computeCompatibility(p([], [], ["Hip-Hop", "R&B"]), p([], [], ["hip hop", "RnB"]));
    expect(r.score).toBe(100);
  });

  it("returns unique artists and tracks for both sides", () => {
    const r = computeCompatibility(p(["A", "B"], ["x"]), p(["B", "C"], ["y"]));
    expect(r.uniqueArtistsA).toEqual(["A"]);
    expect(r.uniqueArtistsB).toEqual(["C"]);
    expect(r.uniqueTracksA.map((t) => t.title)).toEqual(["x"]);
    expect(r.uniqueTracksB.map((t) => t.title)).toEqual(["y"]);
  });

  it("is deterministic and symmetric in score", () => {
    const a = p(["A", "B", "C"], ["x", "y"], ["pop", "indie"]);
    const b = p(["B", "C", "D", "E"], ["y"], ["indie"]);
    const r1 = computeCompatibility(a, b);
    const r2 = computeCompatibility(a, b);
    const r3 = computeCompatibility(b, a);
    expect(r1).toEqual(r2);
    expect(r1.score).toBe(r3.score);
  });
});

describe("tiers", () => {
  it("maps scores to tiers", () => {
    expect(tierFor(null)).toBe("unknown");
    expect(tierFor(5)).toBe("distant");
    expect(tierFor(15)).toBe("overlap");
    expect(tierFor(30)).toBe("kindred");
    expect(tierFor(80)).toBe("twin");
  });
});

describe("rankMatches", () => {
  it("orders by score and breaks ties deterministically by id", () => {
    const you = p(["A", "B"]);
    const list = [cand("z", p(["A", "X"])), cand("a", p(["A", "Y"])), cand("best", p(["A", "B"])), cand("none", p([]))];
    const ranked = rankMatches(you, list);
    expect(ranked.map((m) => m.candidate.id)).toEqual(["best", "a", "z"]);
  });
});

describe("findUnlikelyTwin", () => {
  const you = p(["Kendrick Lamar", "J. Cole", "Drake", "Travis Scott"], [["Not Like Us", "Kendrick Lamar"]], ["Hip hop", "Rap", "Trap"]);
  const ukRap = cand("u", p(["Little Simz", "Kano", "Dave", "Stormzy"], [["Gorilla", "Little Simz"]], ["Rap", "Grime", "UK drill"]));

  it("picks someone with shared genres but different artists and songs", () => {
    const sameArtists = cand("s", p(["Kendrick Lamar", "J. Cole", "Drake"], [], ["Hip hop"]));
    const different = cand("d", p(["Mozart", "Bach", "Chopin"], [], ["Classical"]));
    const out = findUnlikelyTwin(you, [sameArtists, different, ukRap]);
    expect(out.found).toBe(true);
    if (out.found) {
      expect(out.twin.candidate.id).toBe("u");
      expect(out.twin.result.sharedGenres).toContain("Rap");
      expect(out.twin.artistsToExplore).toContain("Little Simz");
      expect(out.twin.why.join(" ")).toMatch(/Rap/);
      expect(out.twin.why.join(" ")).toMatch(/don't share a single top artist/);
    }
  });

  it("requires a real musical connection: zero shared genres never qualifies", () => {
    // Same broad family (hip-hop) but no exact genre in common
    const noSharedGenre = cand("n", p(["Little Simz", "Kano", "Dave"], [], ["Grime", "UK drill"]));
    const out = findUnlikelyTwin(you, [noSharedGenre]);
    expect(out.found).toBe(false);
    if (!out.found) expect(out.suggestion.length).toBeGreaterThan(0);
  });

  it("rejects candidates who share too many songs", () => {
    const sameSongs = cand("t", p(["A", "B", "C"], [["Not Like Us", "Kendrick Lamar"]], ["Rap"]));
    expect(findUnlikelyTwin(you, [sameSongs]).found).toBe(false);
  });

  it("can exclude your best overall twin", () => {
    expect(findUnlikelyTwin(you, [ukRap], { excludeId: "u" }).found).toBe(false);
  });

  it("prefers the strongest genre connection", () => {
    const weaker = cand("w", p(["X1", "X2", "X3"], [], ["Rap", "Jazz", "Classical", "Country"]));
    const out = findUnlikelyTwin(you, [weaker, ukRap]);
    expect(out.found && out.twin.candidate.id).toBe("u");
  });

  it("does not change the normal compatibility score", () => {
    const out = findUnlikelyTwin(you, [ukRap]);
    expect(out.found).toBe(true);
    if (out.found) expect(out.twin.result).toEqual(computeCompatibility(you, ukRap));
  });

  it("does not label anyone when the criteria are not met", () => {
    const out = findUnlikelyTwin(you, [cand("d", p(["Mozart", "Bach", "Chopin"], [], ["Classical"]))]);
    expect(out.found).toBe(false);
  });

  it("explains that genres are needed when the user has none", () => {
    const out = findUnlikelyTwin(p(["A"]), [cand("x", p(["B", "C", "D"], [], ["pop"]))]);
    expect(out.found).toBe(false);
    if (!out.found) expect(out.reason).toMatch(/genre/);
  });
});

describe("demo data sanity", () => {
  it("the sample listener's Unlikely Twin has a real connection and a non-zero score", async () => {
    const { DEMO_PROFILES, SAMPLE_USER_PROFILE } = await import("@/lib/demo-profiles");
    const best = rankMatches(SAMPLE_USER_PROFILE, DEMO_PROFILES)[0];
    const out = findUnlikelyTwin(SAMPLE_USER_PROFILE, DEMO_PROFILES, { excludeId: best.candidate.id });
    expect(out.found).toBe(true);
    if (out.found) {
      expect(out.twin.candidate.id).not.toBe(best.candidate.id);
      expect(out.twin.result.sharedGenres.length).toBeGreaterThan(0);
      expect(out.twin.result.score).toBeGreaterThan(0);
    }
  });
});
