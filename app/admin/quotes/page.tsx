import Link from "next/link";
import { Heart } from "lucide-react";
import { db } from "@/lib/db";
import { parseTags } from "@/lib/tags";
import { dayString } from "@/lib/validation";
import { QuoteForm, type QuoteFormValues } from "@/components/admin/QuoteForm";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { ImportQuotes } from "@/components/admin/ImportQuotes";
import { deleteQuote } from "./actions";

const EMPTY: QuoteFormValues = {
  content: "",
  author: null,
  tags: "",
  isFavorite: false,
  scheduleType: "RANDOM",
  scheduledDate: null,
  startDate: null,
  endDate: null,
  customBackgroundId: null,
};

function uploadedAgo(date: Date): string {
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Dropdown text: admin name, tags, and upload date — never the UUID filename. */
function backgroundLabel(background: {
  url: string;
  label: string | null;
  tags: string;
  createdAt: Date;
}): string {
  const parts: string[] = [];
  if (background.label) parts.push(background.label);
  const tags = parseTags(background.tags);
  if (tags.length > 0) parts.push(tags.join(", "));
  if (parts.length === 0) {
    const file = background.url.split("/").pop() ?? background.url;
    parts.push(`${file.slice(0, 8)}…`); // unnamed + untagged: shortened id as last resort
  }
  parts.push(uploadedAgo(background.createdAt));
  return parts.join(" · ");
}

export default async function QuotesPage({
  searchParams,
}: PageProps<"/admin/quotes">) {
  const { edit } = await searchParams;
  const [quotes, backgrounds] = await Promise.all([
    db.quote.findMany({ orderBy: { createdAt: "desc" } }),
    db.backgroundImage.findMany({
      where: { source: "CUSTOM_UPLOAD" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const editing = typeof edit === "string" ? quotes.find((q) => q.id === edit) : undefined;
  const values: QuoteFormValues = editing
    ? {
        id: editing.id,
        content: editing.content,
        author: editing.author,
        tags: parseTags(editing.tags).join(", "),
        isFavorite: editing.isFavorite,
        scheduleType: editing.scheduleType,
        scheduledDate: dayString(editing.scheduledDate),
        startDate: dayString(editing.startDate),
        endDate: dayString(editing.endDate),
        customBackgroundId: editing.customBackgroundId,
      }
    : EMPTY;

  const backgroundOptions = backgrounds.map((b) => ({
    id: b.id,
    label: backgroundLabel(b),
    url: b.url,
  }));

  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="mb-4 font-serif text-2xl">Import from CSV</h2>
        <ImportQuotes />
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-serif text-2xl">
            {editing ? "Edit quote" : "Add a quote"}
          </h2>
          {editing && (
            <Link href="/admin/quotes" className="font-sans text-sm text-white/60 hover:text-white">
              + New quote instead
            </Link>
          )}
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <QuoteForm values={values} backgrounds={backgroundOptions} />
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-2xl">All quotes ({quotes.length})</h2>
        <ul className="space-y-3">
          {quotes.map((quote) => {
            const tags = parseTags(quote.tags);
            return (
              <li
                key={quote.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-white/5 px-5 py-4"
              >
                <div className="min-w-0 flex-1 basis-72">
                  <p className="truncate font-serif text-lg text-white">{quote.content}</p>
                  <p className="mt-1 font-sans text-xs text-white/50">
                    {quote.author ? quote.author : "Unknown"}
                    {tags.length > 0 && ` · ${tags.join(", ")}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
                  {quote.isFavorite && (
                    <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-rose-300">
                      <Heart className="h-3 w-3 fill-rose-400" /> Favorite
                    </span>
                  )}
                  {quote.scheduleType === "SPECIFIC_DATE" && (
                    <span className="rounded-full bg-white/10 px-2.5 py-1">
                      On {dayString(quote.scheduledDate)}
                    </span>
                  )}
                  {quote.scheduleType === "DATE_RANGE" && (
                    <span className="rounded-full bg-white/10 px-2.5 py-1">
                      {dayString(quote.startDate)} → {dayString(quote.endDate)}
                    </span>
                  )}
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/70">
                    ♥ {quote.upvotes}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/quotes?edit=${quote.id}`}
                    className="rounded-full border border-white/15 px-3 py-1.5 font-sans text-xs text-white/70 transition-colors hover:border-white/40 hover:text-white"
                  >
                    Edit
                  </Link>
                  <DeleteButton action={deleteQuote} id={quote.id} label="this quote" />
                </div>
              </li>
            );
          })}
          {quotes.length === 0 && (
            <li className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center font-sans text-sm text-white/50">
              No quotes yet — add the first one above.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
