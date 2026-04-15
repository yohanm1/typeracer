import { describe, it, expect } from "vitest";
import { transition, canTransition } from "./stateMachine.js";

describe("canTransition", () => {
  it("returns true for valid transitions", () => {
    expect(canTransition("lobby", "countdown")).toBe(true);
    expect(canTransition("countdown", "racing")).toBe(true);
    expect(canTransition("racing", "finished")).toBe(true);
    expect(canTransition("finished", "expired")).toBe(true);
    expect(canTransition("lobby", "expired")).toBe(true);
  });

  it("returns false for invalid transitions", () => {
    expect(canTransition("lobby", "racing")).toBe(false);
    expect(canTransition("racing", "lobby")).toBe(false);
    expect(canTransition("finished", "lobby")).toBe(false);
    expect(canTransition("expired", "lobby")).toBe(false);
  });
});

describe("transition", () => {
  it("returns the new state on valid transition", () => {
    expect(transition("lobby", "countdown")).toBe("countdown");
    expect(transition("countdown", "racing")).toBe("racing");
    expect(transition("racing", "finished")).toBe("finished");
  });

  it("throws on invalid transition", () => {
    expect(() => transition("lobby", "racing")).toThrow("Illegal state transition");
    expect(() => transition("racing", "lobby")).toThrow("Illegal state transition");
    expect(() => transition("expired", "lobby")).toThrow("Illegal state transition");
  });
});
