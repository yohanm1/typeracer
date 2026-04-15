import type { RoomState } from "@typeracer/shared";

const VALID_TRANSITIONS: Record<RoomState, RoomState[]> = {
  lobby: ["countdown", "expired"],
  countdown: ["racing", "expired"],
  racing: ["finished"],
  finished: ["expired"],
  expired: [],
};

/** Returns true if transitioning from `from` to `to` is allowed. */
export function canTransition(from: RoomState, to: RoomState): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Attempt a state transition; throws if the transition is illegal.
 * Returns the new state on success.
 */
export function transition(from: RoomState, to: RoomState): RoomState {
  if (!canTransition(from, to)) {
    throw new Error(`Illegal state transition: ${from} -> ${to}`);
  }
  return to;
}
