import { error, isSameOrigin, json, readJson, requireUser } from "@/lib/api";
import { musicProfileSchema } from "@/lib/validation";
import { cleanProfile } from "@/lib/matching/engine";

export const dynamic = "force-dynamic";

/** Save (create or replace) the signed-in user's Music DNA input. */
export async function PUT(request: Request) {
  if (!isSameOrigin(request)) return error("Forbidden", 403);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return error("Invalid request body.", 400);
  }
  const parsed = musicProfileSchema.safeParse(body);
  if (!parsed.success) {
    return error(parsed.error.issues[0]?.message ?? "Invalid profile.", 422);
  }
  const p = cleanProfile(parsed.data);
  if (p.artists.length + p.tracks.length + p.genres.length === 0) {
    return error("Add at least one artist, song or genre.", 422);
  }

  const { supabase, user } = auth;
  const { error: e1 } = await supabase
    .from("profiles")
    .upsert({ id: user.id, display_name: p.displayName }, { onConflict: "id" });
  if (e1) return error("Couldn't save your profile. Please try again.", 500);

  const { error: e2 } = await supabase.from("music_profiles").upsert(
    {
      user_id: user.id,
      wrapped_year: p.wrappedYear,
      artists: p.artists,
      tracks: p.tracks,
      genres: p.genres,
    },
    { onConflict: "user_id" },
  );
  if (e2) return error("Couldn't save your music. Please try again.", 500);
  return json({ ok: true });
}

/** Remove the saved music profile and turn discovery off. The account remains. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return error("Forbidden", 403);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { supabase, user } = auth;
  await supabase.from("match_preferences").upsert({ user_id: user.id, discovery_enabled: false, consented_at: null }, { onConflict: "user_id" });
  const { error: e } = await supabase.from("music_profiles").delete().eq("user_id", user.id);
  if (e) return error("Couldn't delete your music profile.", 500);
  return json({ ok: true });
}
