import { fnv1a } from "@/lib/schedule";

const SEARCH_ENDPOINT = "https://api.unsplash.com/search/photos";

export type UnsplashPhoto = {
  url: string;
  photographerName: string | null;
  photographerUrl: string | null;
};

/**
 * Search Unsplash for a landscape photo matching `query` (PRD §3A final
 * fallback). Returns null when no key is configured or the request fails —
 * callers then fall through to the gradient tier. Responses are cached for
 * 24h via the Next.js fetch cache.
 */
export async function searchUnsplash(
  query: string,
  dayKey: string,
): Promise<UnsplashPhoto | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key || !query) return null;

  try {
    const url = new URL(SEARCH_ENDPOINT);
    url.searchParams.set("query", query);
    url.searchParams.set("per_page", "10");
    url.searchParams.set("orientation", "landscape");
    url.searchParams.set("content_filter", "high");
    url.searchParams.set("client_id", key);

    const res = await fetch(url, { next: { revalidate: 86_400 } });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      results?: { urls: { regular?: string }; user?: { name?: string; links?: { html?: string } } }[];
    };
    const results = data.results ?? [];
    if (results.length === 0) return null;

    const photo = results[fnv1a(`unsplash:${dayKey}:${query}`) % results.length];
    if (!photo.urls?.regular) return null;

    return {
      url: photo.urls.regular,
      photographerName: photo.user?.name ?? null,
      photographerUrl: photo.user?.links?.html ?? null,
    };
  } catch {
    return null;
  }
}
