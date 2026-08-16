"use client";

import { Trash2 } from "lucide-react";

/** Server-action delete form with a native confirm step. */
export function DeleteButton({
  action,
  id,
  label,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`Delete ${label}?`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-sans text-xs text-white/70 transition-colors hover:border-rose-400/40 hover:text-rose-300"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </form>
  );
}
