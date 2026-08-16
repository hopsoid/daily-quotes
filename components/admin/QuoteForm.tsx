"use client";

import { useActionState, useState } from "react";
import { saveQuote, type QuoteFormState } from "@/app/admin/quotes/actions";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 font-sans text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";
const LABEL = "mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60";

const SCHEDULE_TABS = [
  { value: "RANDOM", label: "Random" },
  { value: "SPECIFIC_DATE", label: "Specific date" },
  { value: "DATE_RANGE", label: "Date range" },
] as const;

export type QuoteFormValues = {
  id?: string;
  content: string;
  author: string | null;
  tags: string;
  isFavorite: boolean;
  scheduleType: "RANDOM" | "SPECIFIC_DATE" | "DATE_RANGE";
  scheduledDate: string | null;
  startDate: string | null;
  endDate: string | null;
  customBackgroundId: string | null;
};

export function QuoteForm({
  values,
  backgrounds,
}: {
  values: QuoteFormValues;
  backgrounds: { id: string; label: string; url: string }[];
}) {
  const [state, formAction, pending] = useActionState<QuoteFormState, FormData>(saveQuote, null);
  const [scheduleType, setScheduleType] = useState(values.scheduleType);
  const [pinnedId, setPinnedId] = useState(values.customBackgroundId ?? "");
  const pinned = backgrounds.find((bg) => bg.id === pinnedId);

  return (
    // Re-key on the quote identity so switching ?edit= targets remounts the
    // uncontrolled inputs with the new quote's values.
    <form key={values.id ?? "new"} action={formAction} className="space-y-5">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <input type="hidden" name="scheduleType" value={scheduleType} />

      <label className="block">
        <span className={LABEL}>Quote</span>
        <textarea
          name="content"
          required
          rows={3}
          defaultValue={values.content}
          placeholder="The quote text…"
          className={`${FIELD} resize-y`}
        />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>Author</span>
          <input name="author" defaultValue={values.author ?? ""} placeholder="Optional" className={FIELD} />
        </label>
        <label className="block">
          <span className={LABEL}>Tags (comma-separated)</span>
          <input name="tags" defaultValue={values.tags} placeholder="nature, wisdom" className={FIELD} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <label className="flex items-center gap-2 font-sans text-sm text-white/80">
          <input
            type="checkbox"
            name="isFavorite"
            defaultChecked={values.isFavorite}
            className="h-4 w-4 accent-white"
          />
          Favorite
        </label>

        <div className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1">
          {SCHEDULE_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setScheduleType(tab.value)}
              className={`rounded-full px-3.5 py-1.5 font-sans text-xs transition-colors ${
                scheduleType === tab.value
                  ? "bg-white text-neutral-900"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {scheduleType === "SPECIFIC_DATE" && (
        <label className="block max-w-xs">
          <span className={LABEL}>Scheduled date</span>
          <input
            type="date"
            name="scheduledDate"
            defaultValue={values.scheduledDate ?? ""}
            required
            className={FIELD}
          />
        </label>
      )}

      {scheduleType === "DATE_RANGE" && (
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={LABEL}>Start date</span>
            <input
              type="date"
              name="startDate"
              defaultValue={values.startDate ?? ""}
              required
              className={FIELD}
            />
          </label>
          <label className="block">
            <span className={LABEL}>End date</span>
            <input
              type="date"
              name="endDate"
              defaultValue={values.endDate ?? ""}
              required
              className={FIELD}
            />
          </label>
        </div>
      )}

      <div className="block max-w-md">
        <label className="block">
          <span className={LABEL}>Pinned background — manual override</span>
          <select
            name="customBackgroundId"
            value={pinnedId}
            onChange={(event) => setPinnedId(event.target.value)}
            className={FIELD}
          >
            <option value="">Auto — tag matching, then Picsum/gradient</option>
            {backgrounds.map((bg) => (
              <option key={bg.id} value={bg.id}>
                {bg.label}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block font-sans text-xs text-white/40">
            Pinning always wins; otherwise uploaded backgrounds matching the
            quote tags are used before any auto-fetch.
          </span>
        </label>
        {pinned && (
          <div className="mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of a runtime-uploaded file */}
            <img
              src={pinned.url}
              alt={pinned.label}
              className="h-24 w-full rounded-lg border border-white/10 object-cover"
            />
          </div>
        )}
      </div>

      {state?.error && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-sm text-rose-300">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : values.id ? "Save changes" : "Add quote"}
      </button>
    </form>
  );
}
