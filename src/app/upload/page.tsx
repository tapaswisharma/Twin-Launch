import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { UploadClient } from "./upload-client";

export const metadata: Metadata = {
  title: "Upload your Wrapped",
  description: "Add your Wrapped screenshots. Text is read on your device - nothing is uploaded.",
};

export default function UploadPage() {
  return (
    <div className="relative overflow-hidden">
      <div className="glow-violet pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full blur-3xl" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-16 lg:px-8">
        <PageIntro eyebrow="Step 1 of 3 · Upload" title="Show us your" accent="Wrapped.">
          Add screenshots of your top artists, songs and genres. We read them right here in your browser.
        </PageIntro>
        <div className="mt-12">
          <UploadClient />
        </div>
      </div>
    </div>
  );
}
