"use client";
/**
 * In-browser OCR with Tesseract.js. The engine, WASM core and English
 * language data are served from this site's own /tesseract folder, so the
 * screenshot never leaves the device and no third-party CDN is contacted.
 */
import type { Worker } from "tesseract.js";
import { mergeParseResults, parseWrappedText, type OcrLine, type ParseResult } from "./parse";

export interface OcrProgress {
  fileIndex: number;
  fileCount: number;
  /** 0-1 progress for the current file */
  progress: number;
  status: string;
}

export interface FileOcrResult {
  fileName: string;
  ok: boolean;
  error?: string;
  parsed?: ParseResult;
  confidence?: number;
}

function assetUrl(path: string) {
  return new URL(path, window.location.origin).toString();
}

/** Load an image file and prepare a high-contrast greyscale canvas for OCR. */
async function preprocess(file: File, invert: boolean | "auto"): Promise<{ canvas: HTMLCanvasElement; inverted: boolean }> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This image couldn't be opened. Try saving it again as PNG or JPG.");
  });
  // Tesseract works best with text around 30px+ high; upscale small screenshots.
  const targetWidth = Math.min(2000, Math.max(1200, bitmap.width));
  const scale = targetWidth / bitmap.width;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Your browser blocked image processing.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  let sum = 0;
  let min = 255;
  let max = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = g;
    sum += g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const mean = sum / (d.length / 4);
  // Light text on a dark/colourful background reads better inverted.
  const doInvert = invert === "auto" ? mean < 128 : invert;
  const range = Math.max(1, max - min);
  for (let i = 0; i < d.length; i += 4) {
    let g = ((d[i] - min) / range) * 255; // contrast stretch
    if (doInvert) g = 255 - g;
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, inverted: doInvert };
}

interface TesseractLine {
  text: string;
  confidence: number;
}
interface TesseractBlock {
  paragraphs?: Array<{ lines?: TesseractLine[] }>;
}

function toLines(data: { text: string; blocks?: TesseractBlock[] | null }): OcrLine[] {
  const lines: OcrLine[] = [];
  for (const b of data.blocks ?? []) {
    for (const p of b.paragraphs ?? []) {
      for (const l of p.lines ?? []) lines.push({ text: l.text, confidence: l.confidence });
    }
  }
  if (lines.length) return lines;
  return data.text.split(/\r?\n/).map((text) => ({ text }));
}

function score(r: ParseResult) {
  return r.artists.length * 2 + r.tracks.length * 2 + r.genres.length;
}

let workerPromise: Promise<Worker> | null = null;
let progressHandler: ((p: number, status: string) => void) | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      return createWorker("eng", 1, {
        workerPath: assetUrl("/tesseract/worker.min.js"),
        corePath: assetUrl("/tesseract/core"),
        langPath: assetUrl("/tesseract/lang"),
        gzip: true,
        cacheMethod: "write", // cache language data in IndexedDB for next time
        logger: (m) => progressHandler?.(m.progress, m.status),
      });
    })().catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

export async function terminateOcr() {
  if (!workerPromise) return;
  const w = await workerPromise.catch(() => null);
  workerPromise = null;
  await w?.terminate();
}

async function recognise(worker: Worker, canvas: HTMLCanvasElement) {
  const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
  const lines = toLines(data as unknown as { text: string; blocks?: TesseractBlock[] });
  return { parsed: parseWrappedText(lines), confidence: data.confidence };
}

/** Run OCR over several screenshots, one at a time, reporting progress. */
export async function extractFromScreenshots(
  files: File[],
  onProgress: (p: OcrProgress) => void,
): Promise<{ merged: ParseResult; perFile: FileOcrResult[] }> {
  const perFile: FileOcrResult[] = [];
  onProgress({ fileIndex: 0, fileCount: files.length, progress: 0, status: "Loading text recognition engine" });

  let worker: Worker;
  try {
    worker = await getWorker();
  } catch {
    throw new Error(
      "The text recognition engine couldn't start in this browser. You can still enter your music manually.",
    );
  }

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    progressHandler = (p, status) =>
      onProgress({
        fileIndex: i,
        fileCount: files.length,
        progress: status === "recognizing text" ? p : 0,
        status: status === "recognizing text" ? "Reading text" : "Preparing",
      });
    try {
      onProgress({ fileIndex: i, fileCount: files.length, progress: 0, status: "Enhancing image" });
      const prepared = await preprocess(file, "auto");
      const first = await recognise(worker, prepared.canvas);
      let best = first;
      // Low confidence or nothing found: try again with the opposite contrast.
      if (score(first.parsed) === 0 || first.confidence < 55) {
        onProgress({ fileIndex: i, fileCount: files.length, progress: 0, status: "Trying a second pass" });
        const alt = await preprocess(file, !prepared.inverted);
        const second = await recognise(worker, alt.canvas);
        if (score(second.parsed) > score(first.parsed) || (score(second.parsed) === score(first.parsed) && second.confidence > first.confidence)) {
          best = second;
        }
      }
      perFile.push({ fileName: file.name, ok: true, parsed: best.parsed, confidence: best.confidence });
    } catch (e) {
      perFile.push({
        fileName: file.name,
        ok: false,
        error: e instanceof Error ? e.message : "We couldn't read this screenshot.",
      });
    }
    onProgress({ fileIndex: i, fileCount: files.length, progress: 1, status: "Done" });
  }
  progressHandler = null;

  const merged = mergeParseResults(perFile.filter((f) => f.parsed).map((f) => f.parsed!));
  return { merged, perFile };
}
