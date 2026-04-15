import { CHARS_PER_WORD } from "./constants.js";

/**
 * Compute gross WPM: (characters typed / 5) / elapsed minutes.
 * Returns 0 if elapsed time is zero or negative.
 */
export function computeWpm(charsTyped: number, elapsedMs: number): number {
  if (elapsedMs <= 0 || charsTyped <= 0) return 0;
  const minutes = elapsedMs / 60_000;
  return Math.round((charsTyped / CHARS_PER_WORD) / minutes);
}

/**
 * Compute accuracy as a percentage: correct keystrokes / total keystrokes * 100.
 * Returns 100 if no keystrokes have been made.
 */
export function computeAccuracy(correctKeystrokes: number, totalKeystrokes: number): number {
  if (totalKeystrokes <= 0) return 100;
  return Math.round((correctKeystrokes / totalKeystrokes) * 10000) / 100;
}
