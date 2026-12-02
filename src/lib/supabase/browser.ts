"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./config";

let client: SupabaseClient | null = null;

/** Browser client (anon key only, protected by Row Level Security). Null when not configured. */
export function getBrowserSupabase(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  if (!client) client = createBrowserClient(env.url, env.anonKey);
  return client;
}
