import { db } from "@/lib/db";
import type { BackgroundImage, Quote } from "@/generated/prisma/client";
import { parseTags } from "@/lib/tags";
import { pickIndex, storedDateToDay } from "@/lib/schedule";
import { gradientForCycle } from "@/lib/gradients";
import { searchUnsplash } from "@/lib/unsplash";
import { PICSUM_CREDIT, picsumUrlFor } from "@/lib/picsum";

export type TodayBackground =
  | { kind: "custom"; url: string; credit: string | null }
  | { kind: "unsplash"; url: string; credit: string | null }
  | { kind: "picsum"; url: string; credit: string | null }
  | { kind: "gradient"; gradient: string; credit: null };

/**
 * Quote of the day (PRD §3A priority logic):
 * scheduled for the cycle date → favorite pool → general pool.
 * Random picks are deterministic per cycle so every client sees the same
 * quote and reloads don't flicker.
 */
export async function resolveQuoteOfDay(cycleKey: string): Promise<Quote | null> {
  const all = await db.quote.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  if (all.length === 0) return null;

  const scheduled = all.filter((q) => {
    if (q.scheduleType === "SPECIFIC_DATE" && q.scheduledDate) {
      return storedDateToDay(q.scheduledDate) === cycleKey;
    }
    if (q.scheduleType === "DATE_RANGE" && q.startDate && q.endDate) {
      return storedDateToDay(q.startDate) <= cycleKey && cycleKey <= storedDateToDay(q.endDate);
    }
    return false;
  });
  if (scheduled.length > 0) return scheduled[pickIndex(cycleKey, scheduled.length)];

  const favorites = all.filter((q) => q.isFavorite);
  const pool = favorites.length > 0 ? favorites : all;
  return pool[pickIndex(cycleKey, pool.length)];
}

/**
 * Background for a quote, loose tag matching chain (PRD §3A):
 * assigned custom (manual override) → all-tags match → any-tag match →
 * favorite customs → Unsplash → Picsum auto-fetch → deterministic gradient.
 */
export async function resolveBackground(
  quote: Quote,
  cycleKey: string,
  options: { picsumEnabled: boolean } = { picsumEnabled: true },
): Promise<TodayBackground> {
  const customs = await db.backgroundImage.findMany({
    where: { source: "CUSTOM_UPLOAD" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const quoteTags = parseTags(quote.tags);
  const pick = (pool: BackgroundImage[], salt: string) =>
    pool.length > 0 ? pool[pickIndex(`${cycleKey}:${salt}`, pool.length)] : undefined;

  const assigned = quote.customBackgroundId
    ? customs.find((b) => b.id === quote.customBackgroundId)
    : undefined;
  const allTagMatch = customs.filter((b) => {
    const bgTags = parseTags(b.tags);
    return quoteTags.length > 0 && quoteTags.every((t) => bgTags.includes(t));
  });
  const anyTagMatch = customs.filter((b) => {
    const bgTags = parseTags(b.tags);
    return quoteTags.some((t) => bgTags.includes(t));
  });
  const favoriteCustoms = customs.filter((b) => b.isFavorite);

  const chosen =
    assigned ?? pick(allTagMatch, "all-tags") ?? pick(anyTagMatch, "any-tag") ?? pick(favoriteCustoms, "favorite");

  if (chosen) {
    return { kind: "custom", url: chosen.url, credit: chosen.photographerName };
  }

  const photo = await searchUnsplash(quoteTags[0] ?? "minimal landscape", cycleKey);
  if (photo) {
    return { kind: "unsplash", url: photo.url, credit: photo.photographerName };
  }

  // Keyless auto-fetch: a seeded picsum photo, stable for the day.
  if (options.picsumEnabled) {
    return {
      kind: "picsum",
      url: picsumUrlFor(`${cycleKey}:${quote.id}`),
      credit: PICSUM_CREDIT,
    };
  }

  return { kind: "gradient", gradient: gradientForCycle(cycleKey), credit: null };
}
