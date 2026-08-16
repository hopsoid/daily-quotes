"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-neutral-950 px-6 text-center">
      <h1 className="font-serif text-4xl text-white">Something went wrong</h1>
      <p className="max-w-md font-sans text-sm text-white/60">
        {error.digest ? `Error reference: ${error.digest}` : error.message}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90"
      >
        Try again
      </button>
    </main>
  );
}
