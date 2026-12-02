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
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-mist-400 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Twin Finder contributors · MIT License</span>
          <span>Screenshots are read on your device and never uploaded.</span>
        </div>
      </div>
    </footer>
  );
}
