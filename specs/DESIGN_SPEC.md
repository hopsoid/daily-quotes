```markdown
# DESIGN_SPEC.md - Visual Sizing, Typography & UX Specs

## 1. Aesthetics & Spatial Hierarchy
* **Design Language**: Editorial, cinematic, immersive, hyper-clean.
* **Typography Pairings**:
  * Primary Quote Text: High-contrast serif (Playfair Display, Cormorant Garamond, or Bodoni).
  * Author & Meta Controls: Minimalist, clean sans-serif (Inter or Plus Jakarta Sans, uppercase tracked out `tracking-widest`).
* **Visual Overlay**: Universal dynamic gradient vignette (`bg-radial from-transparent via-black/30 to-black/70`) over background images to maintain WCAG AA contrast ratios regardless of photo luminosity.

---

## 2. Text Auto-Resizing Engine Specs

The quote auto-resizer must dynamically recalculate font sizes on mount, viewport resize, or content updates.

### Dynamic Canvas Calculations:
1. Target Footprint: The quote bounding box must occupy maximum standard area (88% viewport width, 65% viewport height) without overflowing.
2. Binary Search Scale Algorithm (JS implementation):
   * Set minimum font size (`1rem`), maximum font size (`16rem`).
   * Iteratively measure container `scrollHeight` vs `clientHeight` and `scrollWidth` vs `clientWidth`.
   * Apply optimal font size dynamically in CSS pixels.
3. Fallback Viewport Scaling (`vw` CSS rules based on character count, biased small so the SSR first paint never overflows):
   * `< 60 characters`: `font-size: clamp(3rem, 7.5vw, 16rem)`
   * `60 - 140 characters`: `font-size: clamp(2rem, 5.5vw, 12rem)`
   * `> 140 characters`: `font-size: clamp(1.2rem, 4vw, 5.5rem)`

---

## 3. Interface Overlay & Controls Layout

+-----------------------------------------------------------------------+
|  [ Thursday, Aug 21  ☀ 26° ]                            [Fullscreen]  |
|                                                                       |
|                                                                       |
|                     " High-impact auto-resized                        |
|                       quote text goes here... "                       |
|                                                                       |
|                            — AUTHOR NAME                              |
|                                                                       |
|                                                                       |
|  [ Listen (TTS)]  [ Upvote (♥ 142)]             [ Admin Dashboard ] |
+-----------------------------------------------------------------------+

* **Interactive Pills**: Semi-transparent backdrop blur controls (`backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20`).
* **Pill Scaling**: Pills scale with the viewport (text `clamp(0.875rem, 1.1vw, 2rem)`, icons `1em`, corner offsets `clamp(1.5rem, 2vw, 4rem)`) so signage on wide screens gets proportionally larger chrome.
* **Date / Weather Meta Line**: Borderless serif line top-left (no pill chrome) — full weekday date in the admin timezone, then the weather icon and the day's high (e.g. `Thursday, Aug 21  ☀ 26°`); sun and cloud-sun icons read warm amber, and the text carries the quote's drop shadow for legibility.
* **Inactivity Idle Mode**: Hide interactive UI pills after 10 seconds of mouse inactivity for pristine digital signage display; reveal on hover or touch.

---

## 4. Signage & Motion Details
* **Transitions**: Smooth 1.5s cross-fade image swap; 800ms staggered text fade-in with vertical motion (`opacity 0 -> 1`, `translateY(20px -> 0)`).
* **Wake Lock Logic**: Run continuous screen wake lock request loop to prevent hardware screen dimming or sleep on kiosk hardware.