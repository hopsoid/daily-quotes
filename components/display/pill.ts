/**
 * DESIGN_SPEC §3: one source of pill scale so every overlay control grows
 * with the viewport (floors ≈ the original fixed sizes on small screens).
 * Icons track the pill text at 1em.
 */
export const PILL_TEXT = "text-[clamp(0.875rem,1.1vw,2rem)]";
export const PILL_ICON = "h-[1em] w-[1em]";

export const PILL =
  "flex items-center gap-[clamp(0.5rem,0.7vw,1.25rem)] rounded-full border border-white/20 bg-white/10 px-[clamp(1rem,1.4vw,2.5rem)] py-[clamp(0.625rem,0.8vw,1.25rem)] font-sans text-white backdrop-blur-md transition-colors hover:bg-white/20 " +
  PILL_TEXT;

/** Gap between pills inside a corner cluster. */
export const PILL_GAP = "gap-[clamp(0.75rem,1vw,1.75rem)]";

/** Corner offsets — pinned near the edges even on ultrawide. */
export const CORNER_LEFT = "left-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_RIGHT = "right-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_TOP = "top-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_BOTTOM = "bottom-[clamp(1.5rem,2vw,4rem)]";
