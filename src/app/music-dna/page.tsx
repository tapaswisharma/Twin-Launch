import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { DnaClient } from "./dna-client";

export const metadata: Metadata = { title: "Your Music DNA" };

export default function MusicDnaPage() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-16 lg:px-8">
      <PageIntro eyebrow="Step 3 of 3 · Music DNA" title="This is how you" accent="sound." />
      <div className="mt-12">
        <DnaClient />
      </div>
    </div>
  );
}
