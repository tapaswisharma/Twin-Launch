import Link from "next/link";

export default function NotFound() {
  return (
    <div className="relative mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
      <div className="glow-violet pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" aria-hidden />
      <p className="num relative text-[9rem] leading-none text-outline sm:text-[12rem]">404</p>
      <h1 className="display relative mt-4 text-4xl sm:text-5xl">
        This track <span className="editorial text-lime">skipped.</span>
      </h1>
      <p className="relative mt-4 text-mist-300">The page you&apos;re looking for doesn&apos;t exist.</p>
      <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn btn-primary">Back home</Link>
        <Link href="/upload" className="btn btn-ghost">Find my twin</Link>
      </div>
    </div>
  );
}
