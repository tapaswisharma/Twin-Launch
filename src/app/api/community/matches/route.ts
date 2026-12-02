import { error, json, requireUser } from "@/lib/api";
import { findUnlikelyTwin, rankMatches } from "@/lib/matching/engine";
import { storedListSchema } from "@/lib/validation";
import { hashString } from "@/lib/dna";
import type { CandidateProfile, MusicProfile } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_RETURNED = 24;

/**
 * Real community matches for the signed-in, opted-in user.
 * Returns only public matching fields (nickname, public id, music lists).
 */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { supabase, user } = auth;

  const [{ data: prefs }, { data: profile }, { data: music }] = await Promise.all([
    supabase.from("match_preferences").select("discovery_enabled").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("music_profiles").select("wrapped_year, artists, tracks, genres, updated_at").eq("user_id", user.id).maybeSingle(),
  ]);
  if (!music) return json({ state: "no-profile" as const });
  if (!prefs?.discovery_enabled) return json({ state: "not-opted-in" as const });

  const me: MusicProfile = {
    displayName: profile?.display_name ?? "You",
    wrappedYear: music.wrapped_year,
    artists: storedListSchema.artists.parse(music.artists),
    tracks: storedListSchema.tracks.parse(music.tracks),
    genres: storedListSchema.genres.parse(music.genres),
  };

  const { data: rows, error: e } = await supabase.rpc("get_discovery_candidates", { max_rows: 500 });
  if (e) return error("Couldn't load community profiles right now.", 500);

  const candidates: CandidateProfile[] = (rows ?? []).map((r: Record<string, unknown>) => ({
    id: String(r.public_id),
    displayName: String(r.display_name ?? "Listener"),
    source: "community" as const,
    wrappedYear: (r.wrapped_year as number | null) ?? null,
    artists: storedListSchema.artists.parse(r.artists),
    tracks: storedListSchema.tracks.parse(r.tracks),
    genres: storedListSchema.genres.parse(r.genres),
    hue: hashString(String(r.public_id)) % 360,
  }));

  const ranked = rankMatches(me, candidates).slice(0, MAX_RETURNED).map((m) => m.candidate);
  // The Unlikely Twin is computed here so only that one profile is sent, not the whole pool.
  const unlikely = findUnlikelyTwin(me, candidates, { excludeId: ranked[0]?.id });
  const extra = unlikely.found && !ranked.some((c) => c.id === unlikely.twin.candidate.id) ? [unlikely.twin.candidate] : [];
  return json({
    state: "ok" as const,
    me,
    myUpdatedAt: music.updated_at,
    poolSize: candidates.length,
    candidates: [...ranked, ...extra],
  });
}
