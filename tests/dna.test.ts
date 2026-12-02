import { describe, expect, it } from "vitest";
import { generateMusicDna } from "@/lib/dna";
import type { MusicProfile } from "@/lib/types";

const profile: MusicProfile = {
  displayName: "x",
  wrappedYear: 2025,
  artists: [{ name: "SZA", rank: 1 }, { name: "Frank Ocean", rank: 2 }, { name: "Kendrick Lamar", rank: 3 }],
  tracks: [
    { title: "Saturn", artist: "SZA" },
    { title: "Snooze", artist: "SZA" },
    { title: "luther (with SZA)", artist: "Kendrick Lamar" },
  ],
  genres: [{ name: "R&B" }, { name: "Hip hop" }],
};

describe("Music DNA", () => {
  it("is deterministic", () => {
    expect(generateMusicDna(profile)).toEqual(generateMusicDna(profile));
  });
  it("only uses confirmed data", () => {
    const dna = generateMusicDna(profile);
    expect(dna.counts).toEqual({ artists: 3, tracks: 3, genres: 2 });
    expect(dna.description).toContain("SZA");
    expect(dna.patterns.find((p) => p.label === "Artist loyalty")?.value).toBe("3/3");
    expect(dna.patterns.find((p) => p.label === "On repeat")?.value).toBe("SZA");
    expect(dna.fingerprint).toHaveLength(48);
  });
  it("handles an empty profile without crashing", () => {
    const dna = generateMusicDna({ displayName: "", wrappedYear: null, artists: [], tracks: [], genres: [] });
    expect(dna.counts).toEqual({ artists: 0, tracks: 0, genres: 0 });
    expect(dna.archetype).toBe("The Open Signal");
    expect(dna.patterns).toEqual([]);
  });
});
