import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-neutral-950 px-6 text-center">
      <h1 className="font-serif text-5xl text-white">404</h1>
      <p className="font-sans text-sm text-white/60">This page drifted off the canvas.</p>
      <Link
        href="/"
        className="rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90"
      >
        Back to the display
      </Link>
    </main>
  );
}
