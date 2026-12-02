"use client";
import { motion } from "framer-motion";

/** Renders a profile's fingerprint as a double-helix of sound bars. */
export function DnaStrand({ values, palette, height = 160, className = "" }: { values: number[]; palette: string[]; height?: number; className?: string }) {
  const w = 600;
  const n = values.length;
  const step = w / n;
  const mid = height / 2;
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className={`w-full ${className}`} preserveAspectRatio="none" aria-hidden="true">
      {values.map((v, i) => {
        const phase = Math.sin((i / n) * Math.PI * 4);
        const amp = (0.25 + v * 0.75) * (mid - 8);
        const y1 = mid - amp * phase;
        const y2 = mid + amp * phase;
        const color = palette[i % palette.length];
        return (
          <motion.g
            key={i}
            initial={{ opacity: 0, scaleY: 0 }}
            animate={{ opacity: 1, scaleY: 1 }}
            transition={{ delay: i * 0.012, duration: 0.5 }}
            style={{ transformOrigin: `${i * step + step / 2}px ${mid}px` }}
          >
            <line x1={i * step + step / 2} x2={i * step + step / 2} y1={y1} y2={y2} stroke={color} strokeOpacity={0.35} strokeWidth={1.5} />
            <circle cx={i * step + step / 2} cy={y1} r={2.6 + v * 2} fill={color} />
            <circle cx={i * step + step / 2} cy={y2} r={2 + (1 - v) * 2} fill="#EEF2EE" fillOpacity={0.7} />
          </motion.g>
        );
      })}
    </svg>
  );
}
