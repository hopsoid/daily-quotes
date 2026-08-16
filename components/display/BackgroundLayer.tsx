"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { TodayBackground } from "@/lib/matching";

/** Neutral gradient shown when a remote (picsum/unsplash) image fails to load. */
const ERROR_FALLBACK_GRADIENT = "linear-gradient(135deg, #16222a 0%, #3a6073 100%)";

/** Stable identity per background so AnimatePresence can crossfade swaps. */
function layerKey(background: TodayBackground): string {
  return background.kind === "gradient"
    ? `gradient:${background.gradient}`
    : `${background.kind}:${background.url}`;
}

/**
 * Full-bleed background with the universal vignette overlay (DESIGN_SPEC §1)
 * and a 1.5s cross-fade between swaps (DESIGN_SPEC §4). Remote photos fall
 * back to a gradient if the network fetch fails.
 */
export function BackgroundLayer({ background }: { background: TodayBackground }) {
  const [failedUrls, setFailedUrls] = useState<ReadonlySet<string>>(new Set());
  const imageFailed = background.kind !== "gradient" && failedUrls.has(background.url);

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
          {background.kind === "gradient" || imageFailed ? (
            <div
              className="h-full w-full"
              style={{
                background:
                  background.kind === "gradient" ? background.gradient : ERROR_FALLBACK_GRADIENT,
              }}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed signage image; layout is fixed, no shift risk
            <img
              src={background.url}
              alt=""
              onError={() =>
                setFailedUrls((prev) => new Set(prev).add(background.url))
              }
              className="h-full w-full object-cover"
            />
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-radial from-transparent via-black/30 to-black/70" />
    </div>
  );
}
