import { describe, it, expect } from "vitest";
import { computeWpm, computeAccuracy } from "./scoring.js";

describe("computeWpm", () => {
  it("returns 0 when elapsed time is 0", () => {
    expect(computeWpm(50, 0)).toBe(0);
  });

  it("returns 0 when no characters typed", () => {
    expect(computeWpm(0, 60_000)).toBe(0);
  });

  it("computes correct WPM for 250 chars in 1 minute", () => {
    // 250 chars / 5 = 50 words / 1 minute = 50 WPM
    expect(computeWpm(250, 60_000)).toBe(50);
  });

  it("computes correct WPM for 100 chars in 30 seconds", () => {
    // 100 / 5 = 20 words / 0.5 min = 40 WPM
    expect(computeWpm(100, 30_000)).toBe(40);
  });

  it("rounds to nearest integer", () => {
    // 33 chars / 5 = 6.6 words / 1 min = 6.6 -> 7
    expect(computeWpm(33, 60_000)).toBe(7);
  });
});

describe("computeAccuracy", () => {
  it("returns 100 when no keystrokes", () => {
    expect(computeAccuracy(0, 0)).toBe(100);
  });

  it("returns 100 for perfect typing", () => {
    expect(computeAccuracy(50, 50)).toBe(100);
  });

  it("computes correct accuracy percentage", () => {
    // 45 correct / 50 total = 90%
    expect(computeAccuracy(45, 50)).toBe(90);
  });

  it("handles low accuracy", () => {
    // 1 correct / 10 total = 10%
    expect(computeAccuracy(1, 10)).toBe(10);
  });

  it("rounds to two decimal places", () => {
    // 1 correct / 3 total = 33.33%
    expect(computeAccuracy(1, 3)).toBe(33.33);
  });
});
