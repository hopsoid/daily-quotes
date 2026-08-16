"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Headphones, Heart, Settings } from "lucide-react";
import { FullscreenButton } from "./FullscreenButton";
import type { TodayQuote, TodaySettings } from "@/lib/today";

const PILL =
  "flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 font-sans text-sm text-white backdrop-blur-md transition-colors hover:bg-white/20";

/* Cache the current second so getSnapshot stays stable between notifies. */
let clockCache: { at: number; value: number } | null = null;
function subscribeClock(onChange: () => void) {
  const timer = setInterval(onChange, 1_000);
  return () => clearInterval(timer);
}
function clockSnapshot(): number {
  const now = Date.now();
  if (!clockCache || now - clockCache.at >= 1_000) clockCache = { at: now, value: now };
  return clockCache.value;
}

/** Live clock in the admin's configured timezone (PRD/DESIGN_SPEC top-left). */
function AdminClock({ timezone }: { timezone: string }) {
  // Server snapshot is 0 → renders the "--:--" placeholder, avoiding any
  // hydration mismatch; the real time appears on the first client tick.
  const epoch = useSyncExternalStore(subscribeClock, clockSnapshot, () => 0);
  const now = epoch === 0 ? null : new Date(epoch);

  const time = now
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(now)
    : "--:--";
  const date = now
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(now)
    : "";

  return (
    <div className={`${PILL} pointer-events-none tabular-nums`} aria-live="off">
      <span className="font-medium">{time}</span>
      <span className="text-white/60">{date}</span>
    </div>
  );
}

/**
 * Interactive overlay per DESIGN_SPEC §3. Listen/Upvote become functional in
 * the TTS/upvote chunk; they render inert-but-visible here.
 */
export function ControlPills({
  quote,
  settings,
}: {
  quote: TodayQuote | null;
  settings: TodaySettings;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="absolute left-6 top-6">
        <AdminClock timezone={settings.adminTimezone} />
      </div>

      <div className="pointer-events-auto absolute right-6 top-6">
        <FullscreenButton />
      </div>

      <div className="absolute bottom-6 left-6 flex items-center gap-3">
        <button type="button" disabled className={`${PILL} cursor-not-allowed opacity-60`}>
          <Headphones className="h-4 w-4" />
          Listen
        </button>
        <button type="button" disabled className={`${PILL} cursor-not-allowed opacity-60`}>
          <Heart className="h-4 w-4" />
          {quote ? quote.upvotes : 0}
        </button>
      </div>

      <div className="pointer-events-auto absolute bottom-6 right-6">
        <Link href="/admin" className={PILL}>
          <Settings className="h-4 w-4" />
          Admin
        </Link>
      </div>
    </div>
  );
}
