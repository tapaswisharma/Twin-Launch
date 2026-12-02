"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ImagePlus, Keyboard, Loader2, Lock, ScanText, Sparkles, X } from "lucide-react";
import { ACCEPTED_EXTENSIONS, formatBytes, MAX_FILE_BYTES, MAX_FILES, validateBatch } from "@/lib/file-validation";
import { saveDraft } from "@/lib/store";
import { SAMPLE_USER_PROFILE } from "@/lib/demo-profiles";
import type { FileOcrResult, OcrProgress } from "@/lib/ocr/run-ocr";

interface Selected {
  id: string;
  file: File;
  url: string;
  status: "ready" | "reading" | "done" | "failed";
  progress: number;
  found?: number;
  error?: string;
}

let counter = 0;

export function UploadClient() {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<Selected[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState<string>("");
  const [fatal, setFatal] = useState<string | null>(null);
  const [emptyResult, setEmptyResult] = useState(false);
  const filesRef = useRef(files);
  filesRef.current = files;

  // Release preview URLs when leaving the page.
  useEffect(() => () => filesRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  const addFiles = useCallback((list: FileList | File[]) => {
    const incoming = Array.from(list);
    if (!incoming.length) return;
    setFatal(null);
    setEmptyResult(false);
    setFiles((prev) => {
      const { accepted, errors: errs } = validateBatch(incoming, prev.length);
      setErrors(errs);
      const added = accepted.map((i) => ({
        id: `f${++counter}`,
        file: incoming[i],
        url: URL.createObjectURL(incoming[i]),
        status: "ready" as const,
        progress: 0,
      }));
      return [...prev, ...added];
    });
  }, []);

  // Paste screenshots straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const imgs = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (imgs.length) addFiles(imgs);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  const remove = (id: string) => {
    setFiles((prev) => {
      const f = prev.find((x) => x.id === id);
      if (f) URL.revokeObjectURL(f.url);
      return prev.filter((x) => x.id !== id);
    });
    setEmptyResult(false);
  };

  const run = async () => {
    if (!files.length || running) return;
    setRunning(true);
    setFatal(null);
    setEmptyResult(false);
    setFiles((prev) => prev.map((f) => ({ ...f, status: "ready", progress: 0, error: undefined, found: undefined })));
    try {
      const { extractFromScreenshots } = await import("@/lib/ocr/run-ocr");
      const ids = files.map((f) => f.id);
      const { merged, perFile } = await extractFromScreenshots(
        files.map((f) => f.file),
        (p: OcrProgress) => {
          setStage(p.status);
          setFiles((prev) =>
            prev.map((f) =>
              f.id === ids[p.fileIndex]
                ? { ...f, status: p.status === "Done" ? f.status : "reading", progress: Math.max(f.progress, p.progress) }
                : f,
            ),
          );
        },
      );
      setFiles((prev) =>
        prev.map((f) => {
          const idx = ids.indexOf(f.id);
          const r: FileOcrResult | undefined = perFile[idx];
          if (!r) return f;
          const found = r.parsed ? r.parsed.artists.length + r.parsed.tracks.length + r.parsed.genres.length : 0;
          return { ...f, status: r.ok ? "done" : "failed", progress: 1, found, error: r.error };
        }),
      );
      const total = merged.artists.length + merged.tracks.length + merged.genres.length;
      if (total === 0) {
        setEmptyResult(true);
        setRunning(false);
        return;
      }
      saveDraft({ ...merged, origin: "ocr", screenshotCount: files.length, createdAt: new Date().toISOString() });
      setStage("Done");
      router.push("/review");
    } catch (e) {
      setFatal(e instanceof Error ? e.message : "Something went wrong while reading your screenshots.");
      setRunning(false);
    }
  };

  const startManual = () => {
    saveDraft({ artists: [], tracks: [], genres: [], wrappedYear: null, warnings: [], origin: "manual", screenshotCount: 0, createdAt: new Date().toISOString() });
    router.push("/review");
  };

  const startSample = () => {
    saveDraft({
      artists: SAMPLE_USER_PROFILE.artists,
      tracks: SAMPLE_USER_PROFILE.tracks,
      genres: SAMPLE_USER_PROFILE.genres,
      wrappedYear: SAMPLE_USER_PROFILE.wrappedYear,
      warnings: [],
      origin: "sample",
      screenshotCount: 0,
      createdAt: new Date().toISOString(),
    });
    router.push("/review");
  };

  const totalProgress = files.length ? files.reduce((s, f) => s + (f.status === "done" || f.status === "failed" ? 1 : f.progress), 0) / files.length : 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
      <div>
        {/* Dropzone */}
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!running) addFiles(e.dataTransfer.files);
          }}
          className={`group relative flex min-h-[280px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[1.75rem] border-2 border-dashed px-6 py-12 text-center transition-colors ${
            dragging ? "border-lime bg-lime/5" : "border-white/15 bg-ink-900 hover:border-lime/60"
          } ${running ? "pointer-events-none opacity-60" : ""}`}
        >
          <div className="glow-lime pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 blur-2xl transition-opacity group-hover:opacity-60" aria-hidden />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-lime text-ink-950">
            <ImagePlus className="h-7 w-7" aria-hidden />
          </div>
          <p className="display relative mt-6 text-3xl sm:text-4xl">Drop your Wrapped here</p>
          <p className="relative mt-2 text-mist-300">
            or <span className="text-lime underline underline-offset-4">choose screenshots</span> from your device
          </p>
          <p className="relative mt-4 text-xs text-mist-400">
            JPG, PNG or WebP · up to {formatBytes(MAX_FILE_BYTES)} each · max {MAX_FILES} screenshots · you can also paste
          </p>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={["image/jpeg", "image/png", "image/webp", ...ACCEPTED_EXTENSIONS].join(",")}
            multiple
            className="sr-only"
            disabled={running}
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        {/* Validation errors */}
        <AnimatePresence>
          {errors.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-4 rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                <ul className="space-y-1">
                  {errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
                <button className="ml-auto text-mist-400 hover:text-white" onClick={() => setErrors([])} aria-label="Dismiss errors">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Previews */}
        {files.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <p className="eyebrow">
                {files.length} screenshot{files.length === 1 ? "" : "s"} selected
              </p>
              {!running && (
                <button className="text-xs text-mist-400 hover:text-lime" onClick={() => inputRef.current?.click()}>
                  + Add more
                </button>
              )}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <AnimatePresence>
                {files.map((f) => (
                  <motion.li
                    key={f.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="group relative overflow-hidden rounded-2xl border hairline bg-ink-900"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, never uploaded */}
                    <img src={f.url} alt={`Preview of ${f.file.name}`} className="aspect-[9/16] w-full object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950 via-ink-950/80 to-transparent p-3 pt-10">
                      <p className="truncate text-xs">{f.file.name}</p>
                      <p className="text-[0.7rem] text-mist-400">{formatBytes(f.file.size)}</p>
                      {(f.status === "reading" || f.status === "done" || f.status === "failed") && (
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f.progress * 100)} aria-label={`Reading ${f.file.name}`}>
                          <div className={`h-full rounded-full transition-all ${f.status === "failed" ? "bg-danger" : "bg-lime"}`} style={{ width: `${Math.max(4, f.progress * 100)}%` }} />
                        </div>
                      )}
                      {f.status === "done" && (
                        <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] text-lime">
                          <Check className="h-3 w-3" /> {f.found} item{f.found === 1 ? "" : "s"} found
                        </p>
                      )}
                      {f.status === "failed" && <p className="mt-1.5 text-[0.7rem] text-danger">{f.error}</p>}
                    </div>
                    {!running && (
                      <button
                        onClick={() => remove(f.id)}
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-ink-950/80 text-white backdrop-blur transition hover:bg-danger"
                        aria-label={`Remove ${f.file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        )}

        {/* Action */}
        <div className="mt-8 space-y-4">
          <button className="btn btn-primary w-full sm:w-auto" disabled={!files.length || running} onClick={run}>
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {stage || "Reading"} · {Math.round(totalProgress * 100)}%
              </>
            ) : (
              <>
                <ScanText className="h-4 w-4" /> Read my screenshots
              </>
            )}
          </button>
          {running && (
            <div aria-live="polite" className="text-sm text-mist-400">
              Reading happens on your device. The first run downloads the recognition engine (about 3 MB) from this site, then it&apos;s cached.
            </div>
          )}
          {(fatal || emptyResult) && (
            <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-5">
              <p className="font-semibold">
                {fatal ?? "We couldn't find any artists, songs or genres in these screenshots."}
              </p>
              <p className="mt-1 text-sm text-mist-300">
                {fatal
                  ? "Nothing was lost. You can try again or type your music in yourself."
                  : "Try a sharper screenshot of a list page (Top artists / Top songs), or enter your music manually - it only takes a minute."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button className="btn btn-primary btn-sm" onClick={startManual}>
                  <Keyboard className="h-4 w-4" /> Enter manually
                </button>
                <button className="btn btn-ghost btn-sm" onClick={run}>
                  Try again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <aside className="space-y-5">
        <div className="panel p-6 sm:p-7">
          <p className="eyebrow">Which screenshots?</p>
          <ol className="mt-5 space-y-5">
            {[
              ["Top artists", "The slide listing your top 5 artists. The summary card with both artists and songs works too."],
              ["Top songs", "Your top songs list, ideally with artist names visible."],
              ["Top genres", "If your Wrapped shows genres, add that slide. Optional."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="num flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-lime/40 text-lg text-lime">{i + 1}</span>
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="text-sm text-mist-400">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs leading-relaxed text-mist-400">
            Tip: full-resolution screenshots read best. Crop out anything personal - we only need the lists.
          </p>
        </div>
        <div className="panel flex gap-4 p-6">
          <Lock className="h-5 w-5 shrink-0 text-lime" aria-hidden />
          <p className="text-sm text-mist-300">
            Your screenshots stay on this device. Text is recognised in your browser and the images are discarded when you
            leave this page. <Link href="/privacy" className="text-lime underline-offset-4 hover:underline">Privacy details</Link>
          </p>
        </div>
        <div className="panel p-6">
          <p className="font-semibold">No screenshots handy?</p>
          <div className="mt-4 flex flex-col gap-3">
            <button className="btn btn-ghost btn-sm justify-start" onClick={startManual}>
              <Keyboard className="h-4 w-4" /> Type in your music
            </button>
            <button className="btn btn-ghost btn-sm justify-start" onClick={startSample}>
              <Sparkles className="h-4 w-4" /> Try with sample data
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
