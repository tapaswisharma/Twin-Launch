"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Download, Loader2, Share2 } from "lucide-react";
import { canvasToBlob, renderShareCard, shareSummary, type ShareCardData } from "@/lib/share-card";

export function ShareCard({ data }: { data: ShareCardData }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const key = JSON.stringify(data);

  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    setPreview(null);
    (async () => {
      try {
        const canvas = await renderShareCard(data);
        const b = await canvasToBlob(canvas);
        if (cancelled) return;
        url = URL.createObjectURL(b);
        setBlob(b);
        setPreview(url);
      } catch {
        if (!cancelled) setStatus("Couldn't create the image in this browser.");
      }
    })();
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-render only when the card content changes
  }, [key]);

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(null), 2500);
  };

  const fileName = `twin-finder-${data.score}${data.isDemo ? "-demo" : ""}.png`;
  const summary = () => shareSummary(data, window.location.origin);

  const download = () => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    flash("Saved");
  };

  const share = async () => {
    try {
      const file = blob ? new File([blob], fileName, { type: "image/png" }) : null;
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Twin Finder", text: summary() });
      } else {
        await navigator.share({ title: "Twin Finder", text: summary(), url: window.location.origin });
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") flash("Sharing isn't available here - try Download.");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary());
      flash("Copied");
    } catch {
      flash("Couldn't access the clipboard.");
    }
  };

  return (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,360px)_1fr]">
      <div className="relative mx-auto w-full max-w-[360px] overflow-hidden rounded-[1.5rem] border hairline bg-ink-900 shadow-[0_30px_80px_-20px_rgba(155,92,255,0.45)]">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- generated locally as a blob
          <img src={preview} alt={`Share card: ${data.score}% compatibility${data.isDemo ? " (demo)" : ""}`} className="aspect-[4/5] w-full" />
        ) : (
          <div className="flex aspect-[4/5] w-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-lime" aria-label="Creating card" />
          </div>
        )}
      </div>
      <div>
        <p className="eyebrow">Share card</p>
        <p className="display mt-3 text-4xl">Show off your twin.</p>
        <p className="mt-3 text-mist-300">
          The card only shows the score, nicknames, shared artists and genres. No emails, no screenshots, no private
          details.{data.isDemo && " It's clearly marked as a demo match."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn-primary" onClick={download} disabled={!blob}>
            <Download className="h-4 w-4" /> Download PNG
          </button>
          {canShare && (
            <button className="btn btn-ghost" onClick={share} disabled={!blob}>
              <Share2 className="h-4 w-4" /> Share
            </button>
          )}
          <button className="btn btn-ghost" onClick={copy}>
            <Copy className="h-4 w-4" /> Copy summary
          </button>
        </div>
        <p aria-live="polite" className="mt-3 h-5 text-sm text-lime">
          {status && (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4" /> {status}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
