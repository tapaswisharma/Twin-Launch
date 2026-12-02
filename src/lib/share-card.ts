/**
 * Share cards are drawn on a <canvas> in the browser, so they work offline,
 * on mobile, and without sending anything to a server.
 * Only public, non-personal information is included.
 */
import type { CompatibilityResult } from "./matching/engine";
import { TIER_LABELS } from "./matching/engine";

export interface ShareCardData {
  score: number;
  headline: string;
  tierLabel: string;
  youName: string;
  twinName: string;
  sharedArtists: string[];
  sharedGenres: string[];
  isDemo: boolean;
  kind: "twin" | "unlikely";
}

const HEADLINES: Array<[number, string]> = [
  [70, "Same playlist, different person."],
  [45, "Our music taste has a soulmate."],
  [25, "Kindred ears, found."],
  [10, "Our orbits overlap."],
  [0, "Opposites with a soundtrack."],
];

export function headlineFor(score: number, kind: "twin" | "unlikely" = "twin"): string {
  if (kind === "unlikely") return "Different artists. Same wavelength.";
  return HEADLINES.find(([min]) => score >= min)![1];
}

export function buildShareCardData(
  result: CompatibilityResult,
  opts: { youName: string; twinName: string; isDemo: boolean; kind?: "twin" | "unlikely" },
): ShareCardData {
  const kind = opts.kind ?? "twin";
  const score = result.score ?? 0;
  return {
    score,
    headline: headlineFor(score, kind),
    tierLabel: kind === "unlikely" ? "Unlikely twin" : TIER_LABELS[result.tier],
    youName: opts.youName.slice(0, 24) || "Me",
    twinName: opts.twinName.slice(0, 24),
    sharedArtists: result.sharedArtists.slice(0, 4),
    sharedGenres: result.sharedGenres.slice(0, 3),
    isDemo: opts.isDemo,
    kind,
  };
}

export function shareSummary(d: ShareCardData, url: string): string {
  const parts = [
    `${d.score}% music compatibility${d.isDemo ? " with a DEMO profile" : ""} on Twin Finder - ${d.tierLabel.toLowerCase()}.`,
  ];
  if (d.sharedArtists.length) parts.push(`Shared artists: ${d.sharedArtists.join(", ")}.`);
  if (d.sharedGenres.length) parts.push(`Shared genres: ${d.sharedGenres.join(", ")}.`);
  parts.push(`Find your musical other half: ${url}`);
  return parts.join(" ");
}

function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, font: (s: number) => string) {
  let size = startSize;
  ctx.font = font(size);
  while (ctx.measureText(text).width > maxWidth && size > 18) {
    size -= 2;
    ctx.font = font(size);
  }
  return size;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a 1080x1350 (4:5) card. Returns the canvas. */
export async function renderShareCard(d: ShareCardData): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) await document.fonts.ready;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const display = cssVar("--font-bricolage", "system-ui");
  const sans = cssVar("--font-geist", "system-ui");
  const mono = cssVar("--font-geist-mono", "monospace");
  const serif = cssVar("--font-instrument", "Georgia");
  const LIME = "#D6FF66";
  const accent = d.kind === "unlikely" ? "#9B5CFF" : LIME;

  // background
  ctx.fillStyle = "#080909";
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(8,9,9,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(880, 180, 620, "rgba(155,92,255,0.55)");
  glow(120, 1150, 620, "rgba(79,240,255,0.25)");
  glow(540, 560, 420, d.kind === "unlikely" ? "rgba(255,79,216,0.25)" : "rgba(214,255,102,0.22)");

  // grain
  const noise = ctx.createImageData(W, H);
  let seed = d.score * 9301 + 49297;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (seed * 9301 + 49297) % 233280;
    const v = (seed / 233280) * 255;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v;
    noise.data[i + 3] = 14;
  }
  const tmp = document.createElement("canvas");
  tmp.width = W;
  tmp.height = H;
  tmp.getContext("2d")!.putImageData(noise, 0, 0);
  ctx.drawImage(tmp, 0, 0);

  // sound waves through the middle
  ctx.lineCap = "round";
  const waves = [
    [70, 3, 0, LIME, 4, 0.9],
    [50, 3, 1.2, "#4FF0FF", 2.5, 0.6],
    [90, 2, 2.4, "#9B5CFF", 2.5, 0.7],
    [36, 4, 0.6, "#FF4FD8", 2, 0.55],
  ] as const;
  for (const [amp, freq, phase, color, w, o] of waves) {
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const x = 60 + (W - 120) * t;
      const y = 600 + Math.sin(t * Math.PI * 2 * freq + phase) * amp * Math.sin(Math.PI * t);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = o * 0.5;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // header: logo
  ctx.lineWidth = 7;
  ctx.strokeStyle = LIME;
  ctx.beginPath();
  ctx.arc(92, 102, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#9B5CFF";
  ctx.beginPath();
  ctx.arc(118, 102, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#EEF2EE";
  ctx.font = `700 40px ${display}`;
  ctx.textBaseline = "middle";
  ctx.fillText("twin", 166, 104);
  const tw = ctx.measureText("twin").width;
  ctx.fillStyle = LIME;
  ctx.fillText("finder", 166 + tw, 104);

  // demo badge
  ctx.font = `700 24px ${mono}`;
  const badge = d.isDemo ? "DEMO MATCH" : "COMMUNITY MATCH";
  const bw = ctx.measureText(badge).width + 48;
  ctx.fillStyle = d.isDemo ? "rgba(255,79,216,0.16)" : "rgba(214,255,102,0.14)";
  ctx.strokeStyle = d.isDemo ? "#FF4FD8" : LIME;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(W - 72 - bw, 76, bw, 54, 27);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = d.isDemo ? "#FF8FE6" : LIME;
  ctx.fillText(badge, W - 72 - bw + 24, 104);

  // tier eyebrow
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(238,242,238,0.6)";
  ctx.font = `600 28px ${mono}`;
  ctx.fillText(d.tierLabel.toUpperCase().split("").join(" "), 72, 290);

  // score
  ctx.fillStyle = accent;
  ctx.font = `800 360px ${display}`;
  const scoreText = String(d.score);
  ctx.fillText(scoreText, 56, 590);
  const sw = ctx.measureText(scoreText).width;
  ctx.font = `800 150px ${display}`;
  ctx.fillText("%", 56 + sw + 6, 590);

  // headline
  ctx.fillStyle = "#EEF2EE";
  ctx.font = `italic 400 76px ${serif}`;
  const lines = wrap(ctx, d.headline, W - 144);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, 72, 730 + i * 82));

  // names
  const namesY = 730 + Math.min(lines.length, 2) * 82 + 30;
  ctx.font = `500 34px ${sans}`;
  ctx.fillStyle = "rgba(238,242,238,0.7)";
  const names = `${d.youName}  ×  ${d.twinName}`;
  fitText(ctx, names, W - 144, 34, (s) => `500 ${s}px ${sans}`);
  ctx.fillText(names, 72, namesY);

  // shared lists
  const drawChips = (label: string, items: string[], y: number, color: string) => {
    ctx.fillStyle = "rgba(238,242,238,0.5)";
    ctx.font = `600 22px ${mono}`;
    ctx.fillText(label.split("").join(" "), 72, y);
    let x = 72;
    let rowY = y + 24;
    for (const item of items) {
      ctx.font = `600 30px ${sans}`;
      const text = item.length > 22 ? item.slice(0, 21) + "…" : item;
      const w = ctx.measureText(text).width + 44;
      if (x + w > W - 72) {
        x = 72;
        rowY += 70;
      }
      if (rowY > H - 170) break;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, rowY, w, 56, 28);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + 22, rowY + 29);
      ctx.textBaseline = "alphabetic";
      x += w + 14;
    }
    return rowY + 56;
  };
  let y = namesY + 80;
  if (d.sharedArtists.length) y = drawChips("SHARED ARTISTS", d.sharedArtists, y, LIME) + 50;
  if (d.sharedGenres.length) drawChips("SHARED GENRES", d.sharedGenres, y, "#4FF0FF");
  if (!d.sharedArtists.length && !d.sharedGenres.length) {
    ctx.fillStyle = "rgba(238,242,238,0.6)";
    ctx.font = `400 30px ${sans}`;
    ctx.fillText(d.kind === "unlikely" ? "New artists to discover inside." : "No shared artists - yet.", 72, y + 20);
  }

  // footer
  ctx.fillStyle = "rgba(238,242,238,0.12)";
  ctx.fillRect(72, H - 120, W - 144, 2);
  ctx.fillStyle = "rgba(238,242,238,0.55)";
  ctx.font = `500 24px ${mono}`;
  ctx.fillText("FIND YOUR MUSICAL OTHER HALF", 72, H - 68);
  ctx.textAlign = "right";
  ctx.fillText(d.isDemo ? "FICTIONAL PROFILE" : "TWIN FINDER", W - 72, H - 68);
  ctx.textAlign = "left";
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png"),
  );
}
