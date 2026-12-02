"use client";
import { motion } from "framer-motion";
import { SoundRing } from "./sound-ring";

function wavePath(x1: number, x2: number, y: number, amp: number, freq: number, phase: number) {
  const steps = 80;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    // Envelope: waves swell in the middle where the two identities meet
    const env = Math.sin(Math.PI * t);
    const yy = y + Math.sin(t * Math.PI * 2 * freq + phase) * amp * env;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${yy.toFixed(1)} `;
  }
  return d;
}

const WAVES = [
  { amp: 46, freq: 3, phase: 0, color: "#D6FF66", w: 2.4, o: 0.95 },
  { amp: 34, freq: 3, phase: 1.2, color: "#4FF0FF", w: 1.6, o: 0.7 },
  { amp: 58, freq: 2, phase: 2.4, color: "#9B5CFF", w: 1.6, o: 0.75 },
  { amp: 24, freq: 4, phase: 0.6, color: "#FF4FD8", w: 1.2, o: 0.6 },
];

/**
 * Hero illustration: two abstract listener identities (left / right) whose
 * sound waves meet in the middle. Purely decorative.
 */
export function HeroVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[620px]">
      <div className="glow-lime animate-pulse-soft absolute left-[2%] top-[22%] h-[56%] w-[56%] rounded-full blur-2xl" />
      <div className="glow-violet animate-pulse-soft absolute right-[2%] top-[22%] h-[56%] w-[56%] rounded-full blur-2xl [animation-delay:1.6s]" />
      <svg viewBox="0 0 600 600" className="relative h-full w-full overflow-visible" role="img" aria-label="Illustration of two listeners connecting. The 87% shown is an illustrative example, not a real match statistic.">
        <defs>
          <radialGradient id="orbA" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#F2FFC9" />
            <stop offset="45%" stopColor="#D6FF66" />
            <stop offset="100%" stopColor="#3B5C12" />
          </radialGradient>
          <radialGradient id="orbB" cx="60%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#F4D6FF" />
            <stop offset="40%" stopColor="#9B5CFF" />
            <stop offset="100%" stopColor="#2A0F5C" />
          </radialGradient>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="35%" stopColor="#D6FF66" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#D6FF66" stopOpacity="0" />
          </radialGradient>
          <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {/* orbit rings */}
        <g fill="none" stroke="rgba(238,242,238,0.10)">
          <circle cx="300" cy="300" r="280" strokeDasharray="2 8" />
          <circle cx="300" cy="300" r="220" />
        </g>
        <g className="origin-center animate-spin-slow" style={{ transformOrigin: "300px 300px" }}>
          <circle cx="300" cy="20" r="4" fill="#4FF0FF" />
          <circle cx="80" cy="300" r="3" fill="#FF4FD8" />
          <circle cx="498" cy="440" r="3" fill="#D6FF66" />
        </g>

        {/* connecting sound waves */}
        <g fill="none" strokeLinecap="round">
          {WAVES.map((w, i) => (
            <motion.path
              key={i}
              d={wavePath(110, 490, 300, w.amp, w.freq + 2, w.phase)}
              stroke={w.color}
              strokeWidth={w.w}
              strokeOpacity={w.o}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.6, delay: 0.6 + i * 0.15, ease: "easeInOut" }}
            />
          ))}
        </g>
        {/* listener A */}
        <motion.g
          initial={{ x: -40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <SoundRing seed="listener-a" cx={170} cy={300} r={78} color="#D6FF66" maxLen={30} opacity={0.75} />
          <circle cx="170" cy="300" r="66" fill="url(#orbA)" />
          <circle cx="170" cy="300" r="66" fill="none" stroke="#080909" strokeOpacity="0.25" strokeWidth="10" strokeDasharray="1 7" />
          {/* abstract face: two notes */}
          <circle cx="150" cy="290" r="6" fill="#080909" />
          <circle cx="186" cy="290" r="6" fill="#080909" />
          <path d="M150 318 q18 14 36 0" stroke="#080909" strokeWidth="5" fill="none" strokeLinecap="round" />
        </motion.g>

        {/* listener B */}
        <motion.g
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <SoundRing seed="listener-b" cx={430} cy={300} r={78} color="#B98CFF" maxLen={30} opacity={0.75} />
          <circle cx="430" cy="300" r="66" fill="url(#orbB)" />
          <circle cx="430" cy="300" r="66" fill="none" stroke="#080909" strokeOpacity="0.25" strokeWidth="10" strokeDasharray="1 7" />
          <circle cx="414" cy="290" r="6" fill="#080909" />
          <circle cx="450" cy="290" r="6" fill="#080909" />
          <path d="M414 318 q18 14 36 0" stroke="#080909" strokeWidth="5" fill="none" strokeLinecap="round" />
        </motion.g>

        <circle cx="300" cy="300" r="34" fill="url(#core)" filter="url(#soft)" className="animate-pulse-soft" style={{ transformOrigin: "300px 300px" }} />

        {/* compatibility badge */}
        <motion.g initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.8 }}>
          <rect x="226" y="410" width="148" height="66" rx="33" fill="#111313" stroke="rgba(214,255,102,0.5)" strokeDasharray="4 4" />
          <text x="300" y="452" textAnchor="middle" fill="#D6FF66" fontSize="30" fontWeight="700" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.04em" }}>
            87%
          </text>
          <text x="300" y="500" textAnchor="middle" fill="rgba(238,242,238,0.5)" fontSize="11" style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.2em" }}>
            ILLUSTRATIVE EXAMPLE
          </text>
          <text x="300" y="518" textAnchor="middle" fill="rgba(238,242,238,0.4)" fontSize="10" style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.12em" }}>
            NOT A REAL MATCH
          </text>
        </motion.g>

        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2, duration: 0.8 }}>
          <g transform="translate(40 120)">
            <rect width="132" height="34" rx="17" fill="#111313" stroke="rgba(238,242,238,0.14)" />
            <circle cx="18" cy="17" r="5" fill="#D6FF66" />
            <text x="30" y="22" fill="#EEF2EE" fontSize="13" style={{ fontFamily: "var(--font-geist)" }}>shared artist</text>
          </g>
          <g transform="translate(410 128)">
            <rect width="140" height="34" rx="17" fill="#111313" stroke="rgba(238,242,238,0.14)" />
            <circle cx="18" cy="17" r="5" fill="#FF4FD8" />
            <text x="30" y="22" fill="#EEF2EE" fontSize="13" style={{ fontFamily: "var(--font-geist)" }}>same top song</text>
          </g>
        </motion.g>
      </svg>
    </div>
  );
}
