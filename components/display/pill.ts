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

/**
 * DESIGN_SPEC §3 date + weather meta line — borderless typography over the
 * background instead of pill chrome, a step above the controls in scale and
 * echoing the quote's serif. The shadow matches AutoResizeQuote's legibility
 * treatment so bare text still reads over bright photos.
 */
export const META_TEXT = "font-serif text-[clamp(1.25rem,1.8vw,3rem)] text-white";
export const META_SHADOW = "[text-shadow:0_2px_24px_rgba(0,0,0,0.45)]";
export const META_ICON = "h-[1.1em] w-[1.1em]";
/** Gap between the date and the weather group on the meta line. */
export const META_GROUP_GAP = "gap-[clamp(1.25rem,1.6vw,2.75rem)]";
/** Gap between the weather icon and its temperature. */
export const META_ICON_GAP = "gap-[clamp(0.4rem,0.6vw,1rem)]";

/** Corner offsets — pinned near the edges even on ultrawide. */
export const CORNER_LEFT = "left-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_RIGHT = "right-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_TOP = "top-[clamp(1.5rem,2vw,4rem)]";
export const CORNER_BOTTOM = "bottom-[clamp(1.5rem,2vw,4rem)]";
