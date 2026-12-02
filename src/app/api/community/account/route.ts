import { error, isSameOrigin, json, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Permanently delete the signed-in user's account and all associated rows. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return error("Forbidden", 403);
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  const { error: e } = await auth.supabase.rpc("delete_my_account");
  if (e) return error("Couldn't delete your account. Please try again.", 500);
  await auth.supabase.auth.signOut();
  return json({ ok: true });
}
