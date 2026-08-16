/**
 * Keyless auto-backgrounds from picsum.photos. A fixed seed returns the same
 * photo every time, so seeding by cycle + quote keeps the image stable for
 * the whole day and swaps it at the refresh boundary.
 */
export const PICSUM_CREDIT = "Picsum Photos";

export function picsumUrlFor(seed: string, width = 1920, height = 1080): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;
}
