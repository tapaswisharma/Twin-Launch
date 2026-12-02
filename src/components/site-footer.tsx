import Link from "next/link";
import { LogoMark } from "./logo";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="relative border-t hairline">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="display text-xl">
              twin<span className="text-lime">finder</span>
            </span>
          </div>
          <p className="editorial mt-4 text-2xl text-mist-300">{SITE.tagline}</p>
          <p className="mt-6 max-w-md text-xs leading-relaxed text-mist-400">
            Twin Finder is an independent open-source project. It is not affiliated with, endorsed by or connected to
            Spotify. “Spotify” and “Wrapped” are trademarks of Spotify AB, used here only to describe the screenshots
            you can upload.
          </p>
        </div>
        <div>
          <p className="eyebrow">Product</p>
          <ul className="mt-4 space-y-2 text-sm text-mist-300">
            <li><Link className="hover:text-lime" href="/upload">Upload Wrapped</Link></li>
            <li><Link className="hover:text-lime" href="/music-dna">Music DNA</Link></li>
            <li><Link className="hover:text-lime" href="/results">Find your twin</Link></li>
            <li><Link className="hover:text-lime" href="/dashboard">My profile</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Project</p>
          <ul className="mt-4 space-y-2 text-sm text-mist-300">
            <li><Link className="hover:text-lime" href="/about">About</Link></li>
            <li><Link className="hover:text-lime" href="/privacy">Privacy</Link></li>
            <li><Link className="hover:text-lime" href="/terms">Terms</Link></li>
            <li><a className="hover:text-lime" href={SITE.githubUrl} target="_blank" rel="noreferrer">GitHub</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t hairline">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 px-4 py-7 text-center sm:px-6 lg:px-8">
          <p className="text-xs text-mist-400">
            © 2026 Twin Finder. Open source, made for music lovers.
          </p>
          <p className="text-sm text-mist-300 transition-colors duration-300 hover:text-lime">
            Made with <span aria-label="love" className="text-lime">♡</span> by{" "}
            <span className="font-semibold text-lime">Tapaswi</span>
          </p>
          <p className="text-xs text-mist-500">
            Screenshots are read on your device and never uploaded.
          </p>
        </div>
      </div>
    </footer>
  );
}
