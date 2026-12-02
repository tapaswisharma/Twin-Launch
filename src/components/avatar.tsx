import { hashString } from "@/lib/dna";

/** Abstract, deterministic avatar - never a photo, never personal data. */
export function Avatar({ seed, hue, size = 64, className = "" }: { seed: string; hue?: number; size?: number; className?: string }) {
  const h = hue ?? hashString(seed) % 360;
  const h2 = (h + 60 + (hashString(seed + "b") % 80)) % 360;
  const rot = hashString(seed + "r") % 360;
  const rings = 2 + (hashString(seed + "n") % 3);
  const id = `av-${hashString(seed)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientTransform={`rotate(${rot} .5 .5)`}>
          <stop offset="0%" stopColor={`hsl(${h} 95% 65%)`} />
          <stop offset="100%" stopColor={`hsl(${h2} 90% 45%)`} />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#${id})`} />
      {Array.from({ length: rings }, (_, i) => (
        <circle key={i} cx="32" cy="32" r={10 + i * 7} fill="none" stroke="#080909" strokeOpacity={0.28} strokeWidth="2" />
      ))}
      <circle cx="32" cy="32" r="5" fill="#080909" fillOpacity="0.85" />
    </svg>
  );
}
