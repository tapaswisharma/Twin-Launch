import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };

export default function DashboardPage() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-10 sm:px-6 md:pt-16 lg:px-8">
      <PageIntro eyebrow="Dashboard" title="Your profile," accent="your rules.">
        Manage the Music DNA on this device, save it to the community, and choose whether you can be discovered.
      </PageIntro>
      <div className="mt-12">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[1.75rem] bg-ink-900" />}>
          <DashboardClient />
        </Suspense>
      </div>
    </div>
  );
}
