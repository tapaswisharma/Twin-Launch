import { error, isSameOrigin, json, readJson, requireUser } from "@/lib/api";
import { discoverySchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/** Opt in to / out of twin discovery. Opting in requires a saved music profile. */
export async function PUT(request: Request) {
  if (!isSameOrigin(request)) return error("Forbidden", 403);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  let body: unknown;
  try {
    body = await readJson(request, 1024);
  } catch {
    return error("Invalid request body.", 400);
  }
  const parsed = discoverySchema.safeParse(body);
  if (!parsed.success) return error("Invalid request.", 422);

  const { supabase, user } = auth;
  if (parsed.data.enabled) {
    const { data: music } = await supabase.from("music_profiles").select("id").eq("user_id", user.id).maybeSingle();
    if (!music) return error("Save your Music DNA before turning on discovery.", 409);
  }
  const { error: e } = await supabase.from("match_preferences").upsert(
    {
      user_id: user.id,
      discovery_enabled: parsed.data.enabled,
      consented_at: parsed.data.enabled ? new Date().toISOString() : null,
    },
    { onConflict: "user_id" },
  );
  if (e) return error("Couldn't update your preference.", 500);
  return json({ ok: true, discoveryEnabled: parsed.data.enabled });
}
