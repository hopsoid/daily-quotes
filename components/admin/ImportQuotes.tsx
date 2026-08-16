"use client";

import { useActionState } from "react";
import { FileUp } from "lucide-react";
import { importQuotes, type ImportResult } from "@/app/admin/quotes/actions";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 font-sans text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:font-sans file:text-xs file:text-white";

const TEMPLATE_CSV =
  'content,author,tags,isFavorite\n' +
  '"The only way to do great work is to love what you do.",Steve Jobs,"work, passion",false\n' +
  '"La vie est une fleur dont l\'amour est le miel.",Victor Hugo,"french, love",true\n';

export function ImportQuotes() {
  const [state, formAction, pending] = useActionState<ImportResult, FormData>(importQuotes, null);

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "quotes-template.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
            CSV file (≤1 MB)
          </span>
          <input
            type="file"
            name="file"
            accept=".csv,text/csv"
            required
            className={FIELD}
          />
        </label>
        <label className="flex items-center gap-2 pb-3 font-sans text-sm text-white/80">
          <input
            type="checkbox"
            name="skipDuplicates"
            defaultChecked
            className="h-4 w-4 accent-white"
          />
          Skip duplicates
        </label>
      </div>

      <p className="font-sans text-xs text-white/40">
        Header row required: <code>content</code> (required),{" "}
        <code>author</code>, <code>tags</code> (comma-separated),{" "}
        <code>isFavorite</code> (true/false). Quote fields containing commas.{" "}
        <button
          type="button"
          onClick={downloadTemplate}
          className="underline hover:text-white/70"
        >
          Download a template
        </button>
        .
      </p>

      {state && "error" in state && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-sm text-rose-300">
          {state.error}
        </p>
      )}

      {state && "ok" in state && (
        <div className="space-y-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 font-sans text-sm text-emerald-300">
          <p>
            Imported {state.imported} quote{state.imported === 1 ? "" : "s"}
            {state.skipped > 0 && ` · skipped ${state.skipped} duplicate${state.skipped === 1 ? "" : "s"}`}
            {state.errors.length > 0 && ` · ${state.errors.length} row${state.errors.length === 1 ? "" : "s"} with problems`}
          </p>
          {state.errors.map((error) => (
            <p key={error} className="text-xs text-emerald-200/80">
              {error}
            </p>
          ))}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        <FileUp className="h-4 w-4" />
        {pending ? "Importing…" : "Import quotes"}
      </button>
    </form>
  );
}
