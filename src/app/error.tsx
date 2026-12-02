"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display mt-4 text-4xl sm:text-5xl">
        The needle <span className="editorial text-pink">scratched.</span>
      </h1>
      <p className="mt-4 text-mist-300">An unexpected error happened. Your saved profile on this device is safe.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button className="btn btn-primary" onClick={reset}>Try again</button>
        <Link href="/" className="btn btn-ghost">Back home</Link>
      </div>
    </div>
  );
}
