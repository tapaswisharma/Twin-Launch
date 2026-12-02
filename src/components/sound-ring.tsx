import { hashString } from "@/lib/dna";

/** A circular "frequency" ring: deterministic spikes generated from a seed string. */
export function SoundRing({
  seed,
  cx,
  cy,
  r,
  spikes = 72,
  maxLen = 26,
  color,
  opacity = 0.9,
  strokeWidth = 2.2,
}: {
  seed: string;
  cx: number;
  cy: number;
  r: number;
  spikes?: number;
  maxLen?: number;
  color: string;
  opacity?: number;
  strokeWidth?: number;
}) {
  const lines = Array.from({ length: spikes }, (_, i) => {
    const a = (i / spikes) * Math.PI * 2;
    const h = (hashString(`${seed}-${i}`) % 1000) / 1000;
    const wave = 0.5 + 0.5 * Math.sin(i * 0.45 + h * 2);
    const len = 4 + maxLen * (0.25 + 0.75 * wave * (0.4 + 0.6 * h));
    const x1 = cx + Math.cos(a) * r;
    const y1 = cy + Math.sin(a) * r;
    const x2 = cx + Math.cos(a) * (r + len);
    const y2 = cy + Math.sin(a) * (r + len);
    return { x1, y1, x2, y2, key: i };
  });
  return (
    <g stroke={color} strokeLinecap="round" strokeWidth={strokeWidth} opacity={opacity}>
      {lines.map((l) => (
        <line key={l.key} x1={l.x1.toFixed(2)} y1={l.y1.toFixed(2)} x2={l.x2.toFixed(2)} y2={l.y2.toFixed(2)} />
      ))}
    </g>
  );
}
