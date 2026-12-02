/**
 * Community matching is optional. It switches on automatically when both
 * public Supabase variables are set. The service-role key is never used.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !/^https?:\/\//.test(url)) return null;
  return { url, anonKey };
}

export const isSupabaseConfigured = () => getSupabaseEnv() !== null;
