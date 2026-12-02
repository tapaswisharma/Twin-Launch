"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { GithubIcon } from "./github-icon";
import { Logo } from "./logo";
import { SITE } from "@/lib/site";

const NAV = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/results", label: "Discover" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        scrolled || open ? "border-b hairline bg-ink-950/85 backdrop-blur-md" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm text-mist-300 transition-colors hover:text-lime">
              {n.label}
            </Link>
          ))}
          <a href={SITE.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-sm text-mist-300 transition-colors hover:text-lime">
            <GithubIcon /> GitHub
          </a>
          <Link href="/upload" className="btn btn-primary btn-sm">
            Find my twin
          </Link>
        </nav>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border hairline md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t hairline px-4 pb-6 pt-2 md:hidden" aria-label="Mobile">
          <ul className="flex flex-col">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="display block py-3 text-3xl" onClick={() => setOpen(false)}>
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={SITE.githubUrl} target="_blank" rel="noreferrer" className="display block py-3 text-3xl">
                GitHub
              </a>
            </li>
            <li>
              <Link href="/dashboard" className="display block py-3 text-3xl" onClick={() => setOpen(false)}>
                My profile
              </Link>
            </li>
          </ul>
          <Link href="/upload" className="btn btn-primary mt-4 w-full" onClick={() => setOpen(false)}>
            Find my twin
          </Link>
        </nav>
      )}
    </header>
  );
}
