import { z } from "zod";
import { LIMITS } from "./limits";

const name = z
  .string()
  .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, "").trim())
  .pipe(z.string().min(1).max(LIMITS.nameLength));
const rank = z.number().int().min(1).max(100).optional();

export const musicProfileSchema = z.object({
  displayName: z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001f\u007f<>]/g, "").trim())
    .pipe(z.string().min(1).max(LIMITS.displayName))
    // Nicknames only - block things that look like an email address or URL.
    .refine((s) => !/@|https?:|www\./i.test(s), "Display name can't contain an email address or link"),
  wrappedYear: z.number().int().min(2015).max(2100).nullable(),
  artists: z.array(z.object({ name, rank })).max(LIMITS.itemsPerCategory),
  tracks: z.array(z.object({ title: name, artist: name.optional(), rank })).max(LIMITS.itemsPerCategory),
  genres: z.array(z.object({ name, rank })).max(LIMITS.itemsPerCategory),
});

export type MusicProfileInput = z.infer<typeof musicProfileSchema>;

export const discoverySchema = z.object({ enabled: z.boolean() });

/** jsonb rows coming back from the database are re-validated before use. */
export const storedListSchema = {
  artists: z.array(z.object({ name: z.string(), rank: z.number().optional() })).catch([]),
  tracks: z.array(z.object({ title: z.string(), artist: z.string().optional(), rank: z.number().optional() })).catch([]),
  genres: z.array(z.object({ name: z.string(), rank: z.number().optional() })).catch([]),
};
