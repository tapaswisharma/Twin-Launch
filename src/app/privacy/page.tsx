import type { Metadata } from "next";
import { ProsePage } from "@/components/prose-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <ProsePage eyebrow="Privacy" title="Your taste," accent="your data." updated="2 December 2026">
      <p>
        This page describes what the Twin Finder software actually does. It&apos;s written for this open-source project
        and has not been reviewed by a lawyer; it is not a claim of compliance with any specific law. If you run your
        own copy, you are responsible for your deployment.
      </p>

      <h2>Screenshots</h2>
      <ul>
        <li>Screenshots are read <strong>in your browser</strong> using Tesseract.js (open-source text recognition).</li>
        <li>They are <strong>never uploaded</strong> to our server or any third party, and never stored. The text-recognition engine and language data are loaded from this website itself.</li>
        <li>Image previews exist only in your browser&apos;s memory and are released when you leave the upload page.</li>
      </ul>

      <h2>Your Music DNA on this device</h2>
      <ul>
        <li>The artists, songs, genres, nickname and Wrapped year you confirm are saved in your browser&apos;s local storage so you can come back to them.</li>
        <li>You can remove them any time from your dashboard (“Clear device data”) or by clearing your browser data.</li>
        <li>Demo matching runs entirely in your browser against fictional profiles.</li>
      </ul>

      <h2>Community accounts (optional)</h2>
      <p>Only if the site operator has enabled community matching and you choose to sign in:</p>
      <ul>
        <li>Your <strong>email address</strong> is stored by our authentication provider (Supabase) to send sign-in links. It is never shown to other members and is not included in any matching data.</li>
        <li>When you click “Save my Music DNA”, we store your nickname, Wrapped year, artists, songs and genres in a database protected by row-level security.</li>
        <li>
          <strong>Discovery is off by default.</strong> If you explicitly opt in, other opted-in members can be matched with you and can
          see your nickname and saved music lists. They cannot see your email, account id or any screenshots. Your
          public identifier is a random id, not your account id.
        </li>
        <li>You can opt out, delete your saved Music DNA, or permanently delete your account from the dashboard at any time.</li>
      </ul>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>No Spotify login and no Spotify API access.</li>
        <li>No selling or sharing of data with advertisers.</li>
        <li>No advertising or analytics trackers are included in the code.</li>
        <li>No AI services process your data.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        Without an account, Twin Finder sets no cookies. If you sign in, Supabase sets authentication cookies needed to
        keep you signed in.
      </p>

      <h2>Security</h2>
      <p>
        Database access goes through the signed-in user&apos;s session and row-level security policies; the server never uses
        an admin (“service role”) key. Inputs are validated and size-limited. Found a problem? See SECURITY.md in the
        repository for how to report it privately.
      </p>
    </ProsePage>
  );
}
