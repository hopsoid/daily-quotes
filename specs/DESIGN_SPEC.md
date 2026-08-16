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
1. Target Footprint: The quote bounding box must occupy maximum standard area (70% viewport width, 65% viewport height) without overflowing.
2. Binary Search Scale Algorithm (JS implementation):
   * Set minimum font size (`1rem`), maximum font size (`12rem`).
   * Iteratively measure container `scrollHeight` vs `clientHeight` and `scrollWidth` vs `clientWidth`.
   * Apply optimal font size dynamically in CSS pixels.
3. Fallback Viewport Scaling (`vw` CSS rules based on character count):
   * `< 60 characters`: `font-size: clamp(3rem, 7vw, 8rem)`
   * `60 - 140 characters`: `font-size: clamp(2rem, 4.5vw, 5rem)`
   * `> 140 characters`: `font-size: clamp(1.2rem, 2.8vw, 3rem)`

---

## 3. Interface Overlay & Controls Layout

+-----------------------------------------------------------------------+
|  [Admin Time / Weather Info]                            [Fullscreen]  |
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
* **Inactivity Idle Mode**: Hide interactive UI pills after 10 seconds of mouse inactivity for pristine digital signage display; reveal on hover or touch.

---

## 4. Signage & Motion Details
* **Transitions**: Smooth 1.5s cross-fade image swap; 800ms staggered text fade-in with vertical motion (`opacity 0 -> 1`, `translateY(20px -> 0)`).
* **Wake Lock Logic**: Run continuous screen wake lock request loop to prevent hardware screen dimming or sleep on kiosk hardware.