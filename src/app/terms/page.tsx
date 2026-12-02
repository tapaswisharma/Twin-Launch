import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Terms" title="The" accent="fine print." updated="2 December 2026">
      <p>
        By using Twin Finder you agree to these simple terms. They are written for this open-source project and have
        not been reviewed by a lawyer.
      </p>
      <h2>What Twin Finder is</h2>
      <p>
        A free, open-source tool for comparing music taste for fun. Compatibility scores are calculated from the lists
        you provide and are not a measure of anything beyond overlapping music preferences.
      </p>
      <h2>Not affiliated with Spotify</h2>
      <p>
        Twin Finder is independent and is not affiliated with, endorsed by or sponsored by Spotify AB. “Spotify” and
        “Wrapped” are trademarks of their respective owners and are used only to describe the screenshots you can
        upload.
      </p>
      <h2>Your content</h2>
      <ul>
        <li>Only upload screenshots you have the right to use, and don&apos;t include other people&apos;s personal information.</li>
        <li>Choose a nickname that isn&apos;t your email, phone number or someone else&apos;s name. Don&apos;t use offensive nicknames.</li>
        <li>If you opt in to discovery, you agree that other opted-in members can see your nickname and saved music lists.</li>
      </ul>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t try to scrape, overload or break the service, or to access other people&apos;s data.</li>
        <li>Don&apos;t use Twin Finder to harass or identify people.</li>
      </ul>
      <h2>No warranty</h2>
      <p>
        The software is provided “as is”, without warranty of any kind, as described in the MIT License. Text recognition
        can make mistakes, so please review what it reads. Features may change or be discontinued.
      </p>
      <h2>Changes</h2>
      <p>We may update these terms; the date above shows the latest version.</p>
    </ProsePage>
  );
}
