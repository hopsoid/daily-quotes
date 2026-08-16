"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 font-sans text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";

export function BackgroundUpload() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!(data.get("file") instanceof File) || (data.get("file") as File).size === 0) {
      setError("Choose an image file first.");
      return;
    }

    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/uploads", { method: "POST", body: data });
      if (res.ok) {
        formRef.current?.reset();
        router.refresh();
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "Upload failed");
    } catch {
      setError("Upload failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
            Image (JPEG/PNG/WebP/AVIF, ≤10 MB)
          </span>
          <input
            type="file"
            name="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            required
            className={`${FIELD} file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:font-sans file:text-xs file:text-white`}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
            Name
          </span>
          <input name="label" placeholder="Alpine sunset" className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
            Tags (comma-separated)
          </span>
          <input name="tags" placeholder="nature, calm" className={FIELD} />
        </label>
        <label className="flex items-center gap-2 pb-2.5 font-sans text-sm text-white/80">
          <input type="checkbox" name="isFavorite" className="h-4 w-4 accent-white" />
          Favorite
        </label>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-sm text-rose-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        <Upload className="h-4 w-4" />
        {pending ? "Uploading…" : "Upload"}
      </button>
    </form>
  );
}
