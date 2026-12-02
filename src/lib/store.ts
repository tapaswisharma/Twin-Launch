"use client";
/**
 * Local, in-browser storage for the draft (after OCR) and the confirmed
 * profile. Nothing here leaves the device unless the user explicitly saves
 * to the community. Screenshots are never stored.
 */
import { useCallback, useSyncExternalStore } from "react";
import type { MusicProfile } from "./types";
import type { ParseResult } from "./ocr/parse";

const DRAFT_KEY = "twinfinder:draft:v1";
const PROFILE_KEY = "twinfinder:profile:v1";

export interface Draft extends Omit<ParseResult, "warnings"> {
  warnings: string[];
  /** How the draft was created. */
  origin: "ocr" | "manual" | "sample";
  screenshotCount: number;
  createdAt: string;
}

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    raw = null;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T | null;
  let value: T | null = null;
  try {
    value = raw ? (JSON.parse(raw) as T) : null;
  } catch {
    value = null;
  }
  cache.set(key, { raw, value });
  return value;
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked (private mode) - the app still works for this page view
    cache.set(key, { raw: value === null ? null : JSON.stringify(value), value });
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = () => cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function useStored<T>(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => read<T>(key),
    () => undefined as T | null | undefined,
  );
  const set = useCallback((v: T | null) => write(key, v), [key]);
  /** `undefined` while hydrating on the client, `null` when nothing is stored. */
  return [value, set] as const;
}

export const useDraft = () => useStored<Draft>(DRAFT_KEY);
export const useProfile = () => useStored<MusicProfile>(PROFILE_KEY);

export function saveDraft(d: Draft | null) {
  write(DRAFT_KEY, d);
}
export function saveProfile(p: MusicProfile | null) {
  write(PROFILE_KEY, p);
}
export function clearAllLocalData() {
  write(DRAFT_KEY, null);
  write(PROFILE_KEY, null);
}
