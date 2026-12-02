import { describe, expect, it } from "vitest";
import { isPlausibleName, mergeParseResults, parseWrappedText } from "@/lib/ocr/parse";

describe("parseWrappedText", () => {
  it("parses a two-column summary card (Top Artists | Top Songs)", () => {
    const text = `Top Artists   Top Songs
1 Sabrina Carpenter 1 Espresso
2 Chappell Roan 2 Good Luck, Babe!
3 Charli xcx 3 Birds of a Feather
4 Billie Eilish 4 Taste
5 SZA 5 Saturn
Minutes Listened  Top Genre
48,213  Pop
#SPOTIFYWRAPPED  2024`;
    const r = parseWrappedText(text);
    expect(r.artists.map((a) => a.name)).toEqual(["Sabrina Carpenter", "Chappell Roan", "Charli xcx", "Billie Eilish", "SZA"]);
    expect(r.tracks.map((t) => t.title)).toEqual(["Espresso", "Good Luck, Babe!", "Birds of a Feather", "Taste", "Saturn"]);
    expect(r.artists[0].rank).toBe(1);
    expect(r.wrappedYear).toBe(2024);
  });

  it("handles two columns read one after another", () => {
    const text = `Top Artists Top Songs
1 Mitski
2 Clairo
1 My Love Mine All Mine
2 Sofia`;
    const r = parseWrappedText(text);
    expect(r.artists.map((a) => a.name)).toEqual(["Mitski", "Clairo"]);
    expect(r.tracks.map((t) => t.title)).toEqual(["My Love Mine All Mine", "Sofia"]);
  });

  it("reads 'Top Genre' on the same line", () => {
    const r = parseWrappedText("Top Genre Pop");
    expect(r.genres.map((g) => g.name)).toEqual(["Pop"]);
  });

  it("parses a top songs list with artists on the following line", () => {
    const text = `Your top songs
1. luther
Kendrick Lamar, SZA
2. APT.
ROSÉ, Bruno Mars
3 Pink Pony Club
Chappell Roan`;
    const r = parseWrappedText(text);
    expect(r.tracks).toHaveLength(3);
    expect(r.tracks[0]).toMatchObject({ title: "luther", artist: "Kendrick Lamar, SZA", rank: 1 });
    expect(r.tracks[2]).toMatchObject({ title: "Pink Pony Club", artist: "Chappell Roan" });
  });

  it("splits 'Title - Artist' and 'Title · Artist' lines", () => {
    const r = parseWrappedText("Top songs\n1 Espresso - Sabrina Carpenter\n2 Saturn · SZA");
    expect(r.tracks[0]).toMatchObject({ title: "Espresso", artist: "Sabrina Carpenter" });
    expect(r.tracks[1]).toMatchObject({ title: "Saturn", artist: "SZA" });
  });

  it("parses a genre list", () => {
    const r = parseWrappedText("Your top genres\n1 Pop\n2 Indie\n3 Hip Hop\nAlternative R&B");
    expect(r.genres.map((g) => g.name)).toEqual(["Pop", "Indie", "Hip Hop", "Alternative R&B"]);
  });

  it("handles OCR noise and does not invent entries", () => {
    const text = `|| Top Artists ®
1 Taylor Swift »
2 ~~~~ ~~
3 Noah Kahan
@@@ ### !!!
Share this story`;
    const r = parseWrappedText(text);
    expect(r.artists.map((a) => a.name)).toEqual(["Taylor Swift", "Noah Kahan"]);
    expect(r.tracks).toEqual([]);
  });

  it("returns empty lists plus a warning for unreadable text (OCR failure)", () => {
    const r = parseWrappedText("~~ ,,, ### \n\n %%");
    expect(r.artists).toEqual([]);
    expect(r.tracks).toEqual([]);
    expect(r.genres).toEqual([]);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it("returns empty results for empty input", () => {
    const r = parseWrappedText("");
    expect(r.artists).toHaveLength(0);
    expect(r.wrappedYear).toBeNull();
  });

  it("removes duplicate artists across lines and screenshots", () => {
    const a = parseWrappedText("Top artists\n1 Drake\n2 drake\n3 DRAKE");
    expect(a.artists).toHaveLength(1);
    const merged = mergeParseResults([a, parseWrappedText("Top artists\n1 Drake\n2 Future")]);
    expect(merged.artists.map((x) => x.name)).toEqual(["Drake", "Future"]);
  });

  it("flags numbered lists without a heading as uncertain", () => {
    const r = parseWrappedText("1 Fred again..\n2 Four Tet");
    expect(r.artists).toHaveLength(2);
    expect(r.artists.every((a) => a.uncertain)).toBe(true);
    expect(r.warnings.join(" ")).toMatch(/without a heading/);
  });

  it("flags low-confidence OCR lines", () => {
    const r = parseWrappedText([{ text: "Top artists" }, { text: "1 Mitski", confidence: 30 }]);
    expect(r.artists[0].uncertain).toBe(true);
  });

  it("ignores minutes listened and podcast sections", () => {
    const r = parseWrappedText("Minutes listened\n52,000\nTop podcasts\n1 Some Podcast\nTop artists\n1 Mitski");
    expect(r.artists.map((a) => a.name)).toEqual(["Mitski"]);
  });
});

describe("real OCR output quirks", () => {
  it("strips album-art noise and big formatted numbers", () => {
    const r = parseWrappedText("Your top songs\n3 oo Not Like Us\nKendrick Lamar\nMinutes Listened Top Genre\n48,213 Pop");
    expect(r.tracks[0]).toMatchObject({ title: "Not Like Us", artist: "Kendrick Lamar" });
    expect(r.genres.map((g) => g.name)).toEqual(["Pop"]);
  });
  it("keeps names with legitimate punctuation like R&B", () => {
    const r = parseWrappedText("Your top genres\n1 Hip Hop\n2 R&B\n3 Pop");
    expect(r.genres.map((g) => g.name)).toEqual(["Hip Hop", "R&B", "Pop"]);
  });
  it("merges a song without artist into the same song with an artist across screenshots", () => {
    const a = parseWrappedText("Top Artists Top Songs\n1 SZA 1 luther");
    const b = parseWrappedText("Your top songs\n1 luther\nKendrick Lamar, SZA");
    const m = mergeParseResults([a, b]);
    expect(m.tracks).toHaveLength(1);
    expect(m.tracks[0]).toMatchObject({ title: "luther", artist: "Kendrick Lamar, SZA", rank: 1 });
  });
});

describe("isPlausibleName", () => {
  it("accepts short real names and rejects noise", () => {
    expect(isPlausibleName("U2")).toBe(true);
    expect(isPlausibleName("SZA")).toBe(true);
    expect(isPlausibleName("ee")).toBe(false);
    expect(isPlausibleName("~~~~")).toBe(false);
    expect(isPlausibleName("aaaaaa")).toBe(false);
    expect(isPlausibleName("R&B")).toBe(true);
    expect(isPlausibleName("Fred again..")).toBe(true);
  });
});
