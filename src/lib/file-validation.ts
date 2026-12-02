export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per screenshot
export const MAX_FILES = 10;

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

export type FileCheck = { ok: true } | { ok: false; reason: string };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateFile(file: FileLike): FileCheck {
  const ext = file.name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? "";
  const typeOk = (ACCEPTED_TYPES as readonly string[]).includes(file.type);
  const extOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(ext);
  // Some browsers report an empty type; fall back to the extension then.
  if (!(typeOk || (file.type === "" && extOk))) {
    return { ok: false, reason: `“${file.name}” isn't a JPG, PNG or WebP image.` };
  }
  if (file.size === 0) return { ok: false, reason: `“${file.name}” is empty.` };
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      reason: `“${file.name}” is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_BYTES)} per screenshot.`,
    };
  }
  return { ok: true };
}

/** Validate a new batch against what is already selected. */
export function validateBatch(
  incoming: FileLike[],
  existingCount: number,
): { accepted: number[]; errors: string[] } {
  const accepted: number[] = [];
  const errors: string[] = [];
  incoming.forEach((file, i) => {
    const check = validateFile(file);
    if (!check.ok) {
      errors.push(check.reason);
      return;
    }
    if (existingCount + accepted.length >= MAX_FILES) {
      errors.push(`You can add up to ${MAX_FILES} screenshots. “${file.name}” was skipped.`);
      return;
    }
    accepted.push(i);
  });
  return { accepted, errors };
}
