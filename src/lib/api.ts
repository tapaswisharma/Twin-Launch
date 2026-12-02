import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getServerSupabase } from "./supabase/server";

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function error(message: string, status: number) {
  return json({ error: message }, status);
}

/** Resolve the Supabase client + signed-in user, or a ready-made error response. */
export async function requireUser(): Promise<
  { ok: true; supabase: SupabaseClient; user: User } | { ok: false; response: NextResponse }
> {
  const supabase = await getServerSupabase();
  if (!supabase) return { ok: false, response: error("Community matching isn't configured on this deployment.", 503) };
  const { data, error: err } = await supabase.auth.getUser();
  if (err || !data.user) return { ok: false, response: error("Please sign in first.", 401) };
  return { ok: true, supabase, user: data.user };
}

/** Same-origin check for state-changing requests (defence in depth against CSRF). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients; cookies are SameSite=Lax anyway
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function readJson(request: Request, maxBytes = 64 * 1024): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("too large");
  return JSON.parse(text);
}
