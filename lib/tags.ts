/**
 * Tags are stored in SQLite as JSON array strings (see PRD schema note).
 * These helpers convert between storage and working representations.
 */

export function parseTags(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((t): t is string => typeof t === "string");
  } catch {
    // fall through to comma-separated handling for manually edited rows
  }
  return raw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

/** Normalize a comma-separated admin input into a clean unique lowercase list. */
export function normalizeTagInput(input: string): string[] {
  return [...new Set(
    input
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  )];
}

export function tagsToJson(tags: string[]): string {
  return JSON.stringify(tags);
}
