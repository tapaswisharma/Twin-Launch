import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";
import { ResultsClient } from "./results-client";

export const metadata: Metadata = { title: "Find your twin" };

export default function ResultsPage() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-16 lg:px-8">
      <PageIntro eyebrow="Discover" title="Meet your musical" accent="other half." />
      <div className="mt-10">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[1.75rem] bg-ink-900" />}>
          <ResultsClient />
        </Suspense>
      </div>
    </div>
  );
}
