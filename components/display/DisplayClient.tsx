"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import type { TodayPayload } from "@/lib/today";
import { BackgroundLayer } from "./BackgroundLayer";
import { AutoResizeQuote } from "./AutoResizeQuote";
import { ControlPills } from "./ControlPills";
import { useIdle } from "@/hooks/useIdle";
import { useWakeLock } from "@/hooks/useWakeLock";

/* DESIGN_SPEC §4: 800ms staggered entrance, opacity 0→1, translateY 20px→0 */
const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.25 } },
} as const;
const item = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" as const } },
};

/** PRD §3C: cursor hides after 3s of inactivity. */
const CURSOR_IDLE_MS = 3_000;
/** DESIGN_SPEC §3: interactive pills hide after 10s of inactivity. */
const PILLS_IDLE_MS = 10_000;
/** Safety poll so a sleeping kiosk catches up past the refresh boundary. */
const POLL_INTERVAL_MS = 60_000;

export function DisplayClient({ initial }: { initial: TodayPayload }) {
  const [payload, setPayload] = useState(initial);
  const [quotePx, setQuotePx] = useState<number | null>(null);
  const { quote, background, weather, settings } = payload;

  // The byline holds a fixed ratio to whatever the quote's binary search
  // actually produced, so the two always read as one unit.
  const handleFit = useCallback((px: number) => setQuotePx(px), []);

  const cursorIdle = useIdle(CURSOR_IDLE_MS);
  const pillsIdle = useIdle(PILLS_IDLE_MS);
  useWakeLock();

  // `!== false` keeps auto-hide on for a stale payload predating the setting.
  const pillsHidden = pillsIdle && settings.pillsAutoHideEnabled !== false;

  // Swap the quote at the admin-timezone refresh boundary without a reload
  // (PRD §3B): one precise timeout, re-armed after each fetch, plus a light
  // poll that recovers from sleep/clock drift.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const scheduleNext = (at: number) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => void swap(), Math.max(at - Date.now(), 0));
    };

    const swap = async () => {
      try {
        const res = await fetch("/api/today", { cache: "no-store" });
        if (res.ok) {
          const next = (await res.json()) as TodayPayload;
          setPayload(next);
          scheduleNext(next.nextRefreshAt);
        }
      } catch {
        // Offline — the safety poll retries; keep displaying the current quote.
      }
    };

    scheduleNext(initial.nextRefreshAt);
    const poll = setInterval(() => void swap(), POLL_INTERVAL_MS);

    return () => {
      clearTimeout(timeout);
      clearInterval(poll);
    };
    // initial.nextRefreshAt seeds the first timeout; payload swaps re-arm it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main
      className={`relative h-dvh w-screen overflow-hidden ${cursorIdle ? "cursor-none" : ""}`}
    >
      <BackgroundLayer background={background} />

      {quote ? (
        <motion.div
          key={quote.id}
          variants={container}
          initial="hidden"
          animate="visible"
          className="relative z-10 flex h-full w-full flex-col items-center justify-center"
        >
          <motion.div variants={item}>
            <AutoResizeQuote text={quote.content} onFit={handleFit} />
          </motion.div>
          {quote.author && (
            <motion.p
              variants={item}
              // clamp() is the SSR/pre-measurement fallback; inline px takes
              // over once the quote's fit reports a size.
              className="px-6 text-center font-sans text-[clamp(1rem,1.6vw,3.5rem)] uppercase tracking-widest text-white/85"
              style={
                quotePx === null
                  ? undefined
                  : {
                      fontSize: `${Math.round(Math.min(56, Math.max(16, quotePx * 0.24)))}px`,
                      marginTop: `${Math.round(Math.min(28, Math.max(8, quotePx * 0.12)))}px`,
                    }
              }
            >
              — {quote.author}
            </motion.p>
          )}
        </motion.div>
      ) : (
        <div className="relative z-10 flex h-full items-center justify-center px-6">
          <p className="text-center font-sans text-[clamp(0.875rem,1.3vw,1.75rem)] uppercase tracking-widest text-white/60">
            No quotes yet — add some in the admin dashboard
          </p>
        </div>
      )}

      <div
        className={`transition-opacity duration-700 ${
          pillsHidden ? "invisible opacity-0" : "opacity-100"
        }`}
      >
        <ControlPills quote={quote} settings={settings} weather={weather} />
      </div>
    </main>
  );
}
