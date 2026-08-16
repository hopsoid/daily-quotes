import { fnv1a } from "@/lib/schedule";

/**
 * Deterministic gradient fallback backgrounds (final tier of the PRD §3A
 * matching chain) for when no custom image matches and Unsplash is absent.
 * Dark, editorial tones that keep white serif text readable without vignette.
 */
const GRADIENTS: string[] = [
  "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
  "linear-gradient(135deg, #1a2a6c 0%, #b21f1f 50%, #fdbb2d 100%)",
  "linear-gradient(135deg, #16222a 0%, #3a6073 100%)",
  "linear-gradient(160deg, #232526 0%, #414345 100%)",
  "linear-gradient(135deg, #2b5876 0%, #4e4376 100%)",
  "linear-gradient(135deg, #360033 0%, #0b8793 100%)",
  "linear-gradient(135deg, #093028 0%, #237a57 100%)",
  "linear-gradient(135deg, #000000 0%, #434343 100%)",
];

export function gradientForCycle(cycleKey: string): string {
  return GRADIENTS[fnv1a(`gradient:${cycleKey}`) % GRADIENTS.length];
}
