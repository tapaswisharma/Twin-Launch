import { describe, expect, it } from "vitest";
import { MAX_FILE_BYTES, MAX_FILES, validateBatch, validateFile } from "@/lib/file-validation";

const f = (name: string, type: string, size = 1000) => ({ name, type, size });

describe("file validation", () => {
  it("accepts jpg, jpeg, png and webp", () => {
    expect(validateFile(f("a.jpg", "image/jpeg")).ok).toBe(true);
    expect(validateFile(f("a.jpeg", "image/jpeg")).ok).toBe(true);
    expect(validateFile(f("a.png", "image/png")).ok).toBe(true);
    expect(validateFile(f("a.webp", "image/webp")).ok).toBe(true);
  });
  it("falls back to the extension when the browser gives no type", () => {
    expect(validateFile(f("a.PNG", "")).ok).toBe(true);
  });
  it("rejects other types", () => {
    expect(validateFile(f("a.gif", "image/gif")).ok).toBe(false);
    expect(validateFile(f("a.pdf", "application/pdf")).ok).toBe(false);
    expect(validateFile(f("a.heic", "image/heic")).ok).toBe(false);
    expect(validateFile(f("a.png.exe", "")).ok).toBe(false);
  });
  it("rejects empty and oversized files", () => {
    expect(validateFile(f("a.png", "image/png", 0)).ok).toBe(false);
    const big = validateFile(f("a.png", "image/png", MAX_FILE_BYTES + 1));
    expect(big.ok).toBe(false);
    if (!big.ok) expect(big.reason).toMatch(/limit/);
  });
  it("enforces the maximum number of files", () => {
    const batch = Array.from({ length: 4 }, (_, i) => f(`${i}.png`, "image/png"));
    const r = validateBatch(batch, MAX_FILES - 2);
    expect(r.accepted).toEqual([0, 1]);
    expect(r.errors).toHaveLength(2);
  });
});
