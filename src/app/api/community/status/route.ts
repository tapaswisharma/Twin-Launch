import { json } from "@/lib/api";
import { getServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** What the dashboard needs to know. Never returns the email or auth id. */
export async function GET() {
  const supabase = await getServerSupabase();
  if (!supabase) return json({ configured: false, signedIn: false });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return json({ configured: true, signedIn: false });

  const [{ data: profile }, { data: music }, { data: prefs }, size] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", data.user.id).maybeSingle(),
    supabase.from("music_profiles").select("updated_at, artists, tracks, genres").eq("user_id", data.user.id).maybeSingle(),
    supabase.from("match_preferences").select("discovery_enabled").eq("user_id", data.user.id).maybeSingle(),
    supabase.rpc("get_community_size"),
  ]);

  return json({
    configured: true,
    signedIn: true,
    displayName: profile?.display_name ?? null,
    hasMusicProfile: !!music,
    musicUpdatedAt: music?.updated_at ?? null,
    counts: music
      ? {
          artists: Array.isArray(music.artists) ? music.artists.length : 0,
          tracks: Array.isArray(music.tracks) ? music.tracks.length : 0,
          genres: Array.isArray(music.genres) ? music.genres.length : 0,
        }
      : null,
    discoveryEnabled: !!prefs?.discovery_enabled,
    communitySize: typeof size.data === "number" ? size.data : null,
  });
}
