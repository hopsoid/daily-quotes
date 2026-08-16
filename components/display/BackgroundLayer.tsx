"use client";

import { AnimatePresence, motion } from "motion/react";
import type { TodayBackground } from "@/lib/matching";

/** Stable identity per background so AnimatePresence can crossfade swaps. */
function layerKey(background: TodayBackground): string {
  return background.kind === "gradient"
    ? `gradient:${background.gradient}`
    : `${background.kind}:${background.url}`;
}

/**
 * Full-bleed background with the universal vignette overlay (DESIGN_SPEC §1)
 * and a 1.5s cross-fade between swaps (DESIGN_SPEC §4).
 */
export function BackgroundLayer({ background }: { background: TodayBackground }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <AnimatePresence>
        <motion.div
          key={layerKey(background)}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        >
          {background.kind === "gradient" ? (
            <div className="h-full w-full" style={{ background: background.gradient }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed signage image; layout is fixed, no shift risk
            <img src={background.url} alt="" className="h-full w-full object-cover" />
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-radial from-transparent via-black/30 to-black/70" />
    </div>
  );
}
