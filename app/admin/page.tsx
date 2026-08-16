import Link from "next/link";
import { db } from "@/lib/db";
import { getTodayPayload } from "@/lib/today";

const CARD = "rounded-2xl border border-white/10 bg-white/5 p-6";
const LABEL = "font-sans text-xs uppercase tracking-widest text-white/50";

export default async function AdminOverviewPage() {
  const [totalQuotes, favoriteQuotes, totalBackgrounds, today] = await Promise.all([
    db.quote.count(),
    db.quote.count({ where: { isFavorite: true } }),
    db.backgroundImage.count(),
    getTodayPayload(),
  ]);
  const pinnedBackground = today.quote
    ? await db.backgroundImage.findFirst({
        where: { quotes: { some: { id: today.quote.id } } },
      })
    : null;

  const customBackgroundName =
    pinnedBackground?.label ?? pinnedBackground?.url.split("/").pop() ?? "custom image";
  const backgroundDescription =
    today.background.kind === "gradient"
      ? "Gradient fallback"
      : today.background.kind === "unsplash"
        ? `Unsplash${today.background.credit ? ` — ${today.background.credit}` : ""}`
        : today.background.kind === "picsum"
          ? "Picsum (auto-fetched)"
          : `Custom image — ${customBackgroundName}`;

  return (
    <div className="space-y-10">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className={CARD}>
          <p className={LABEL}>Quotes</p>
          <p className="mt-2 font-serif text-4xl">{totalQuotes}</p>
        </div>
        <div className={CARD}>
          <p className={LABEL}>Favorites</p>
          <p className="mt-2 font-serif text-4xl">{favoriteQuotes}</p>
        </div>
        <div className={CARD}>
          <p className={LABEL}>Backgrounds</p>
          <p className="mt-2 font-serif text-4xl">{totalBackgrounds}</p>
        </div>
      </section>

      <section className={CARD}>
        <p className={LABEL}>Currently on display</p>
        {today.quote ? (
          <>
            <blockquote className="mt-3 font-serif text-2xl leading-snug text-white">
              “{today.quote.content}”
            </blockquote>
            <p className="mt-2 font-sans text-sm text-white/60">
              — {today.quote.author ?? "Unknown"} · {backgroundDescription}
            </p>
          </>
        ) : (
          <p className="mt-3 font-sans text-sm text-white/60">
            Nothing to display — <Link href="/admin/quotes" className="underline">add a quote</Link>.
          </p>
        )}
        <p className="mt-4 font-sans text-xs text-white/40">
          Refreshes daily at {today.settings.refreshTime} ({today.settings.adminTimezone}).{" "}
          <Link href="/" className="underline">View display →</Link>
        </p>
      </section>
    </div>
  );
}
