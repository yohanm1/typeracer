import { describe, it, expect, beforeEach } from "vitest";
import type { Player } from "@typeracer/shared";
import { processKeystroke, processBackspace } from "./raceValidator.js";

const PASSAGE = "Hello World";
const RACE_START = Date.now() - 10_000;

function makePlayer(): Player {
  return {
    id: "test-player",
    name: "Test",
    role: "host",
    connected: true,
    progress: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    finishedAt: null,
    wpm: 0,
    accuracy: 100,
  };
}

describe("processKeystroke", () => {
  let player: Player;

  beforeEach(() => {
    player = makePlayer();
  });

  it("advances cursor on correct character", () => {
    const ok = processKeystroke(player, PASSAGE, "H", 0, RACE_START);
    expect(ok).toBe(true);
    expect(player.progress).toBe(1);
    expect(player.correctKeystrokes).toBe(1);
    expect(player.totalKeystrokes).toBe(1);
  });

  it("does not advance cursor on wrong character", () => {
    const ok = processKeystroke(player, PASSAGE, "X", 0, RACE_START);
    expect(ok).toBe(false);
    expect(player.progress).toBe(0);
    expect(player.correctKeystrokes).toBe(0);
    expect(player.totalKeystrokes).toBe(1);
  });

  it("tracks accuracy after mixed input", () => {
    processKeystroke(player, PASSAGE, "H", 0, RACE_START);
    processKeystroke(player, PASSAGE, "X", 1, RACE_START);
    processKeystroke(player, PASSAGE, "e", 1, RACE_START);
    expect(player.progress).toBe(2);
    expect(player.correctKeystrokes).toBe(2);
    expect(player.totalKeystrokes).toBe(3);
    expect(player.accuracy).toBeLessThan(100);
  });

  it("sets finishedAt when passage is complete", () => {
    for (let i = 0; i < PASSAGE.length; i++) {
      processKeystroke(player, PASSAGE, PASSAGE[i], i, RACE_START);
    }
    expect(player.progress).toBe(PASSAGE.length);
    expect(player.finishedAt).not.toBeNull();
  });

  it("ignores keystrokes after player finishes", () => {
    for (let i = 0; i < PASSAGE.length; i++) {
      processKeystroke(player, PASSAGE, PASSAGE[i], i, RACE_START);
    }
    const ok = processKeystroke(player, PASSAGE, "X", PASSAGE.length, RACE_START);
    expect(ok).toBe(false);
  });

  it("rejects keystroke with wrong index", () => {
    const ok = processKeystroke(player, PASSAGE, "H", 5, RACE_START);
    expect(ok).toBe(false);
    expect(player.progress).toBe(0);
    expect(player.totalKeystrokes).toBe(0);
  });

  it("computes WPM greater than zero during race", () => {
    processKeystroke(player, PASSAGE, "H", 0, RACE_START);
    expect(player.wpm).toBeGreaterThan(0);
  });

  it("updates accuracy even on wrong keystrokes", () => {
    processKeystroke(player, PASSAGE, "H", 0, RACE_START);
    expect(player.accuracy).toBe(100);
    processKeystroke(player, PASSAGE, "X", 1, RACE_START);
    expect(player.accuracy).toBe(50);
  });
});

describe("processBackspace", () => {
  let player: Player;

  beforeEach(() => {
    player = makePlayer();
  });

  it("moves cursor back", () => {
    player.progress = 3;
    const ok = processBackspace(player);
    expect(ok).toBe(true);
    expect(player.progress).toBe(2);
  });

  it("does not go below 0", () => {
    player.progress = 0;
    const ok = processBackspace(player);
    expect(ok).toBe(false);
    expect(player.progress).toBe(0);
  });

  it("does nothing if player is finished", () => {
    player.progress = PASSAGE.length;
    player.finishedAt = Date.now();
    const ok = processBackspace(player);
    expect(ok).toBe(false);
    expect(player.progress).toBe(PASSAGE.length);
  });

  it("does not change keystroke counts", () => {
    player.progress = 5;
    player.totalKeystrokes = 7;
    player.correctKeystrokes = 5;
    processBackspace(player);
    expect(player.totalKeystrokes).toBe(7);
    expect(player.correctKeystrokes).toBe(5);
  });
});
