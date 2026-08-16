"use client";

import { useState } from "react";
import { motion } from "motion/react";
import type { TodayPayload } from "@/lib/today";
import { BackgroundLayer } from "./BackgroundLayer";
import { AutoResizeQuote } from "./AutoResizeQuote";

/* DESIGN_SPEC §4: 800ms staggered entrance, opacity 0→1, translateY 20px→0 */
const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.25 } },
} as const;
const item = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" as const } },
};

export function DisplayClient({ initial }: { initial: TodayPayload }) {
  const [payload] = useState(initial);
  const { quote, background } = payload;

  return (
    <main className="relative h-dvh w-screen overflow-hidden">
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
            <AutoResizeQuote text={quote.content} />
          </motion.div>
          {quote.author && (
            <motion.p
              variants={item}
              className="mt-4 px-6 text-center font-sans text-sm uppercase tracking-widest text-white/85 sm:text-base"
            >
              — {quote.author}
            </motion.p>
          )}
        </motion.div>
      ) : (
        <div className="relative z-10 flex h-full items-center justify-center px-6">
          <p className="text-center font-sans text-sm uppercase tracking-widest text-white/60">
            No quotes yet — add some in the admin dashboard
          </p>
        </div>
      )}
    </main>
  );
}
