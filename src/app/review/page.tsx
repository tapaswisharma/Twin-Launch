import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";
import { ReviewClient } from "./review-client";

export const metadata: Metadata = { title: "Review your music" };

export default function ReviewPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="glow-cyan pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-60 blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-16 lg:px-8">
        <PageIntro eyebrow="Step 2 of 3 · Review" title="Did we hear you" accent="right?">
          Fix anything the scanner misread, remove what doesn&apos;t belong and add what&apos;s missing. Only what you
          confirm is used.
        </PageIntro>
        <div className="mt-12">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[1.75rem] bg-ink-900" />}>
            <ReviewClient />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
