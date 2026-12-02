"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CloudUpload, Database, Eye, EyeOff, Loader2, LogOut, Mail, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { clearAllLocalData, useProfile } from "@/lib/store";
import { generateMusicDna } from "@/lib/dna";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { editProfile } from "@/app/music-dna/dna-client";
import { Avatar } from "@/components/avatar";

interface Status {
  configured: boolean;
  signedIn: boolean;
  displayName?: string | null;
  hasMusicProfile?: boolean;
  musicUpdatedAt?: string | null;
  counts?: { artists: number; tracks: number; genres: number } | null;
  discoveryEnabled?: boolean;
  communitySize?: number | null;
}

function ConfirmButton({ label, confirmLabel, onConfirm, className = "" }: { label: React.ReactNode; confirmLabel: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      className={`btn btn-sm ${armed ? "bg-danger text-ink-950" : "btn-ghost"} ${className}`}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

export function DashboardClient() {
  const router = useRouter();
  const params = useSearchParams();
  const [profile] = useProfile();
  const configured = isSupabaseConfigured();
  const [status, setStatus] = useState<Status | null>(configured ? null : { configured: false, signedIn: false });
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(
    params.get("auth") === "failed" ? { tone: "error", text: "That sign-in link was invalid or expired. Please request a new one." } : null,
  );
  const [consent, setConsent] = useState(false);

  const refresh = useCallback(async () => {
    if (!configured) return;
    try {
      const res = await fetch("/api/community/status", { cache: "no-store" });
      setStatus(await res.json());
    } catch {
      setStatus({ configured: true, signedIn: false });
      setMessage({ tone: "error", text: "Couldn't reach the server." });
    }
  }, [configured]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const call = async (key: string, url: string, method: string, body?: unknown) => {
    setBusy(key);
    setMessage(null);
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      await refresh();
      return true;
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Something went wrong." });
      return false;
    } finally {
      setBusy(null);
    }
  };

  const sendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage({ tone: "error", text: "Please enter a valid email address." });
      return;
    }
    setBusy("login");
    setMessage(null);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
    });
    setBusy(null);
    setMessage(error ? { tone: "error", text: "Couldn't send the sign-in link. Please try again in a minute." } : { tone: "ok", text: "Check your inbox for a sign-in link." });
  };

  const signOut = async () => {
    setBusy("signout");
    await getBrowserSupabase()?.auth.signOut();
    setBusy(null);
    await refresh();
    router.refresh();
  };

  const saveToCommunity = async () => {
    if (!profile) return;
    const ok = await call("save", "/api/community/profile", "PUT", {
      displayName: profile.displayName,
      wrappedYear: profile.wrappedYear,
      artists: profile.artists,
      tracks: profile.tracks,
      genres: profile.genres,
    });
    if (ok) setMessage({ tone: "ok", text: "Your Music DNA is saved to the community." });
  };

  const dna = profile ? generateMusicDna(profile) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* LOCAL PROFILE */}
      <section className="panel p-6 sm:p-8" aria-labelledby="local-title">
        <p className="eyebrow">On this device</p>
        <h2 id="local-title" className="display mt-3 text-3xl">Your Music DNA</h2>
        {profile === undefined ? (
          <div className="mt-6 h-32 animate-pulse rounded-2xl bg-ink-950/60" />
        ) : profile === null || !dna ? (
          <div className="mt-6">
            <p className="text-mist-300">You haven&apos;t created a profile yet.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/upload" className="btn btn-primary btn-sm">Upload Wrapped</Link>
              <Link href="/review?start=manual" className="btn btn-ghost btn-sm">Enter manually</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center gap-4">
              <Avatar seed={profile.displayName + dna.archetype} size={56} />
              <div>
                <p className="font-semibold">{profile.displayName}</p>
                <p className="display text-2xl text-lime">{dna.archetype}</p>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
              {[
                ["Artists", dna.counts.artists],
                ["Songs", dna.counts.tracks],
                ["Genres", dna.counts.genres],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-ink-950/60 py-3">
                  <dt className="text-xs text-mist-400">{k}</dt>
                  <dd className="num text-3xl">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/results" className="btn btn-primary btn-sm">Find my twin <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/music-dna" className="btn btn-ghost btn-sm">View DNA</Link>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  editProfile(profile);
                  router.push("/review");
                }}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <ConfirmButton label={<><Trash2 className="h-3.5 w-3.5" /> Clear device data</>} confirmLabel="Tap again to clear" onConfirm={() => clearAllLocalData()} />
            </div>
            <p className="mt-4 text-xs text-mist-400">Stored in your browser&apos;s local storage. Clearing it removes your profile from this device only.</p>
          </>
        )}
      </section>

      {/* COMMUNITY */}
      <section className="panel relative overflow-hidden p-6 sm:p-8" aria-labelledby="community-title">
        <div className="glow-violet pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl" aria-hidden />
        <div className="relative">
          <p className="eyebrow">Community discovery</p>
          <h2 id="community-title" className="display mt-3 text-3xl">Be findable</h2>

          {message && (
            <p role={message.tone === "error" ? "alert" : "status"} className={`mt-4 rounded-xl p-3 text-sm ${message.tone === "error" ? "bg-danger/15 text-danger" : "bg-lime/10 text-lime"}`}>
              {message.text}
            </p>
          )}

          {!status ? (
            <div className="mt-6 flex items-center gap-2 text-mist-400"><Loader2 className="h-4 w-4 animate-spin" /> Checking…</div>
          ) : !status.configured ? (
            <div className="mt-6 space-y-4 text-mist-300">
              <p className="flex gap-3"><Database className="mt-1 h-5 w-5 shrink-0 text-lime" aria-hidden /> Community matching isn&apos;t connected on this deployment, so accounts and real matches are unavailable. Everything else works on your device, and demo matches are always available.</p>
              <p className="text-sm text-mist-400">Running your own copy? Add your Supabase URL and anon key as environment variables and apply the migration in <code className="text-mist-100">supabase/migrations</code>. See the README.</p>
              <Link href="/results?mode=demo" className="btn btn-ghost btn-sm">Try demo matches</Link>
            </div>
          ) : !status.signedIn ? (
            <form onSubmit={sendLink} className="mt-6">
              <p className="text-mist-300">Sign in with a one-time email link. Your email is used only to sign you in and is never shown to other members.</p>
              <label htmlFor="email" className="sr-only">Email address</label>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input id="email" type="email" autoComplete="email" required className="field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                <button className="btn btn-primary btn-sm shrink-0" disabled={busy === "login"}>
                  {busy === "login" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send link
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-ink-950/60 p-4">
                  <p className="text-xs text-mist-400">Saved profile</p>
                  <p className="mt-1 font-semibold">{status.hasMusicProfile ? status.displayName ?? "Saved" : "Not saved"}</p>
                  {status.musicUpdatedAt && <p className="text-xs text-mist-400">Updated {new Date(status.musicUpdatedAt).toLocaleDateString()}</p>}
                </div>
                <div className="rounded-2xl bg-ink-950/60 p-4">
                  <p className="text-xs text-mist-400">Members discoverable</p>
                  <p className="num mt-1 text-3xl">{status.communitySize ?? "–"}</p>
                </div>
              </div>

              <div>
                <button className="btn btn-primary btn-sm" onClick={saveToCommunity} disabled={!profile || busy === "save"}>
                  {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudUpload className="h-4 w-4" />}
                  {status.hasMusicProfile ? "Update saved DNA" : "Save my Music DNA"}
                </button>
                <p className="mt-2 text-xs text-mist-400">
                  {profile ? "Saves your nickname, Wrapped year, artists, songs and genres. Never screenshots." : "Create a profile on this device first."}
                </p>
              </div>

              <div className="rounded-2xl border hairline p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">Twin discovery is {status.discoveryEnabled ? <span className="text-lime">on</span> : "off"}</p>
                    <p className="text-sm text-mist-400">
                      {status.discoveryEnabled ? "Other opted-in members can be matched with you." : "Nobody can see your profile."}
                    </p>
                  </div>
                  {status.discoveryEnabled ? <Eye className="h-6 w-6 text-lime" /> : <EyeOff className="h-6 w-6 text-mist-400" />}
                </div>
                {!status.discoveryEnabled && (
                  <label className="mt-4 flex items-start gap-3 text-sm text-mist-300">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-[#D6FF66]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                    <span>
                      I agree that other opted-in members can see my nickname and saved artists, songs and genres for
                      matching. I can turn this off at any time.
                    </span>
                  </label>
                )}
                <div className="mt-4">
                  {status.discoveryEnabled ? (
                    <button className="btn btn-ghost btn-sm" disabled={busy === "disc"} onClick={() => call("disc", "/api/community/discovery", "PUT", { enabled: false })}>
                      <EyeOff className="h-4 w-4" /> Opt out
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!consent || !status.hasMusicProfile || busy === "disc"}
                      onClick={async () => {
                        if (await call("disc", "/api/community/discovery", "PUT", { enabled: true })) setConsent(false);
                      }}
                    >
                      <Eye className="h-4 w-4" /> Opt in to discovery
                    </button>
                  )}
                  {!status.hasMusicProfile && !status.discoveryEnabled && <p className="mt-2 text-xs text-mist-400">Save your Music DNA first.</p>}
                </div>
              </div>

              {status.discoveryEnabled && (
                <Link href="/results?mode=community" className="btn btn-ghost btn-sm">
                  See real matches <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <div className="flex flex-wrap gap-3 border-t hairline pt-6">
                <button className="btn btn-ghost btn-sm" onClick={signOut} disabled={busy === "signout"}>
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
                {status.hasMusicProfile && (
                  <ConfirmButton
                    label={<><Trash2 className="h-4 w-4" /> Delete saved DNA</>}
                    confirmLabel="Tap again to delete"
                    onConfirm={() => call("del", "/api/community/profile", "DELETE")}
                  />
                )}
                <ConfirmButton
                  label={<><Trash2 className="h-4 w-4" /> Delete account</>}
                  confirmLabel="Tap again: delete forever"
                  onConfirm={async () => {
                    if (await call("acct", "/api/community/account", "DELETE")) {
                      await getBrowserSupabase()?.auth.signOut();
                      setMessage({ tone: "ok", text: "Your account and all saved data were deleted." });
                      await refresh();
                    }
                  }}
                />
              </div>
            </div>
          )}
          <p className="mt-8 flex items-start gap-2 text-xs text-mist-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-lime" aria-hidden /> Other members only ever see your nickname and music lists. Never your email, account id or screenshots.
          </p>
        </div>
      </section>
    </div>
  );
}
