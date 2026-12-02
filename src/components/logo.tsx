import Link from "next/link";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="15" cy="20" r="10.5" fill="none" stroke="#D6FF66" strokeWidth="3" />
      <circle cx="25" cy="20" r="10.5" fill="none" stroke="#9B5CFF" strokeWidth="3" />
      <path d="M20 11.2a10.5 10.5 0 0 1 0 17.6a10.5 10.5 0 0 1 0-17.6z" fill="#D6FF66" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Twin Finder home">
      <LogoMark className="h-7 w-7 transition-transform duration-500 group-hover:rotate-180" />
      <span className="display text-[1.15rem] tracking-[-0.03em]">
        twin<span className="text-lime">finder</span>
      </span>
    </Link>
  );
}
