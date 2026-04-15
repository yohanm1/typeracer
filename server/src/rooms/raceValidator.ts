import type { Player } from "@typeracer/shared";
import { computeWpm, computeAccuracy } from "@typeracer/shared";

/**
 * Validate a keystroke against the expected passage character.
 * Correct keys advance the cursor; wrong keys are recorded for accuracy
 * but do not advance. Returns whether the cursor advanced.
 */
export function processKeystroke(
  player: Player,
  passage: string,
  char: string,
  index: number,
  raceStartedAt: number,
): boolean {
  if (player.finishedAt !== null) return false;
  if (index !== player.progress) return false;
  if (index >= passage.length) return false;

  player.totalKeystrokes++;
  const expected = passage[index];
  const correct = char === expected;

  if (correct) {
    player.correctKeystrokes++;
    player.progress++;
  }

  const elapsed = Date.now() - raceStartedAt;
  player.wpm = computeWpm(player.progress, elapsed);
  player.accuracy = computeAccuracy(player.correctKeystrokes, player.totalKeystrokes);

  if (player.progress >= passage.length) {
    player.finishedAt = Date.now();
  }

  return correct;
}

/**
 * Handle backspace: move cursor back by one (minimum 0).
 * Returns true if cursor moved.
 */
export function processBackspace(player: Player): boolean {
  if (player.finishedAt !== null) return false;
  if (player.progress <= 0) return false;
  player.progress--;
  return true;
}
