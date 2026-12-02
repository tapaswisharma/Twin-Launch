export function PageIntro({
  eyebrow,
  title,
  accent,
  children,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-4 text-5xl sm:text-7xl">
        {title} {accent && <span className="editorial text-lime">{accent}</span>}
      </h1>
      {children && <div className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">{children}</div>}
    </div>
  );
}
