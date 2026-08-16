import { Heart, Save } from "lucide-react";
import { db } from "@/lib/db";
import { parseTags } from "@/lib/tags";
import { BackgroundUpload } from "@/components/admin/BackgroundUpload";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { updateBackground, deleteBackground } from "./actions";

const CARD = "rounded-2xl border border-white/10 bg-white/5 p-5";
const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-sans text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";

export default async function BackgroundsPage() {
  const backgrounds = await db.backgroundImage.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-10">
      <section className={CARD}>
        <h2 className="mb-4 font-serif text-2xl">Upload a background</h2>
        <BackgroundUpload />
      </section>

      <section>
        <h2 className="mb-4 font-serif text-2xl">All backgrounds ({backgrounds.length})</h2>
        {backgrounds.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/15 px-5 py-8 text-center font-sans text-sm text-white/50">
            No custom backgrounds yet — uploads appear here and join the matching chain by tag.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {backgrounds.map((background) => (
              <div key={background.id} className={CARD}>
                <div className="overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of a runtime-uploaded file */}
                  <img
                    src={background.url}
                    alt={parseTags(background.tags).join(", ") || "background"}
                    className="h-40 w-full object-cover"
                  />
                </div>

                <form action={updateBackground} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={background.id} />
                  <label className="block">
                    <span className="mb-1 block font-sans text-xs uppercase tracking-widest text-white/50">
                      Name
                    </span>
                    <input
                      name="label"
                      defaultValue={background.label ?? ""}
                      placeholder="Shown when pinning to a quote"
                      className={FIELD}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block font-sans text-xs uppercase tracking-widest text-white/50">
                      Tags
                    </span>
                    <input
                      name="tags"
                      defaultValue={parseTags(background.tags).join(", ")}
                      className={FIELD}
                    />
                  </label>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-sans text-sm text-white/80">
                      <input
                        type="checkbox"
                        name="isFavorite"
                        defaultChecked={background.isFavorite}
                        className="h-4 w-4 accent-white"
                      />
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          background.isFavorite ? "fill-rose-400 text-rose-400" : "text-white/50"
                        }`}
                      />
                      Favorite
                    </label>
                    <button
                      type="submit"
                      className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-sans text-xs text-white/70 transition-colors hover:border-white/40 hover:text-white"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save
                    </button>
                  </div>
                </form>
                {/* Sibling, never nested — a <form> inside the update form
                    would be dropped by the HTML parser and its submit button
                    would fall through to the update action. */}
                <div className="mt-3">
                  <DeleteButton
                    action={deleteBackground}
                    id={background.id}
                    label="this background"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
