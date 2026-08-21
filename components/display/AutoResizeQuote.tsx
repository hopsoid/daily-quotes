"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const MIN_PX = 16; // 1rem
const MAX_PX = 256; // 16rem

/**
 * Fallback viewport scaling by character count (DESIGN_SPEC §2.3).
 * Used for the SSR'd first paint before the binary search runs — biased
 * small so it never overflows pre-hydration; the search corrects upward.
 */
function tierForLength(length: number): string {
  if (length < 60) return "clamp(3rem, 7.5vw, 16rem)";
  if (length <= 140) return "clamp(2rem, 5.5vw, 12rem)";
  return "clamp(1.2rem, 4vw, 5.5rem)";
}

/** useLayoutEffect without the SSR warning. */
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Quote text that fills the 88vw × 65vh footprint (DESIGN_SPEC §2.1) without
 * overflowing: binary-search the largest px font size whose scroll dimensions
 * fit, re-running on viewport resize, content change, and font load.
 */
export function AutoResizeQuote({
  text,
  onFit,
}: {
  text: string;
  onFit?: (px: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [fontSize, setFontSize] = useState<string>(() => tierForLength(text.length));

  useIsomorphicLayoutEffect(() => {
    const box = boxRef.current;
    const el = textRef.current;
    if (!box || !el) return;

    const compute = () => {
      // If the SSR tier already overflows at min size, keep min — never smaller.
      let lo = MIN_PX;
      let hi = MAX_PX;
      let best = MIN_PX;

      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        el.style.fontSize = `${mid}px`;
        const overflow =
          box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth;
        if (overflow) {
          hi = mid - 1;
        } else {
          best = mid;
          lo = mid + 1;
        }
      }
      el.style.fontSize = `${best}px`;
      setFontSize(`${best}px`);
      onFit?.(best);
    };

    compute();
    const fontsReady = document.fonts?.ready.then(compute);
    const observer = new ResizeObserver(compute);
    observer.observe(box);

    return () => {
      observer.disconnect();
      fontsReady?.catch(() => undefined);
    };
  }, [text, onFit]);

  return (
    <div
      ref={boxRef}
      className="flex h-[65vh] max-h-[65vh] w-[88vw] max-w-[88vw] items-center justify-center overflow-hidden"
    >
      <p
        ref={textRef}
        style={{ fontSize }}
        className="text-center font-serif leading-[1.15] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.45)]"
      >
        {text}
      </p>
    </div>
  );
}
