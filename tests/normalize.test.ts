import { describe, expect, it } from "vitest";
import { dedupeByKey, normalizeArtist, normalizeGenre, normalizeTrackTitle } from "@/lib/matching/normalize";
import { genreFamilies } from "@/lib/matching/genres";

describe("normalisation", () => {
  it("normalises artists", () => {
    expect(normalizeArtist("  The Weeknd ")).toBe("weeknd");
    expect(normalizeArtist("Beyoncé")).toBe("beyonce");
    expect(normalizeArtist("Simon & Garfunkel")).toBe(normalizeArtist("Simon and Garfunkel"));
    expect(normalizeArtist("JAY-Z")).toBe("jayz");
    expect(normalizeArtist("P!nk")).toBe("pink");
  });
  it("normalises track titles", () => {
    expect(normalizeTrackTitle("luther (with SZA)")).toBe("luther");
    expect(normalizeTrackTitle("Song ft. Someone")).toBe("song");
    expect(normalizeTrackTitle("Heroes - 2017 Remaster")).toBe("heroes");
    expect(normalizeTrackTitle("Don't Stop Me Now")).toBe("dont stop me now");
  });
  it("normalises genres", () => {
    expect(normalizeGenre("Hip-Hop")).toBe("hip hop");
    expect(normalizeGenre("R&B")).toBe("r and b");
    expect(normalizeGenre("K-Pop")).toBe("k pop");
  });
  it("dedupes keeping the best rank", () => {
    const out = dedupeByKey([{ name: "SZA", rank: 3 }, { name: "sza", rank: 1 }, { name: "" }], (x) => normalizeArtist(x.name));
    expect(out).toEqual([{ name: "SZA", rank: 1 }]);
  });
  it("maps genres to families", () => {
    expect(genreFamilies("indie pop").sort()).toEqual(["indie-alt", "pop"]);
    expect(genreFamilies("UK Drill")).toEqual(["hip-hop"]);
    expect(genreFamilies("Bollywood")).toEqual(["south-asian"]);
    expect(genreFamilies("xyzzy")).toEqual([]);
  });
});
