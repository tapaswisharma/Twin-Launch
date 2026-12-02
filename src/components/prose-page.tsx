export function ProsePage({ eyebrow, title, accent, updated, children }: { eyebrow: string; title: string; accent?: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden">
      <div className="glow-violet pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full blur-3xl" aria-hidden />
      <article className="relative mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6 md:pt-16">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="display mt-4 text-5xl sm:text-7xl">
          {title} {accent && <span className="editorial text-lime">{accent}</span>}
        </h1>
        {updated && <p className="mt-4 text-sm text-mist-400">Last updated {updated}</p>}
        <div className="prose-tf mt-12 space-y-6 text-lg leading-relaxed text-mist-300 [&_a]:text-lime [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:display [&_h2]:mt-14 [&_h2]:text-3xl [&_h2]:text-mist-100 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-mist-100 [&_ul]:space-y-2">
          {children}
        </div>
      </article>
    </div>
  );
}
