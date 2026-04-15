import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { Passage } from "@typeracer/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const passagesPath = path.resolve(__dirname, "passages.json");
const passages: Passage[] = JSON.parse(readFileSync(passagesPath, "utf-8"));

/** Pick a random passage from the curated pool. */
export function getRandomPassage(): Passage {
  const idx = Math.floor(Math.random() * passages.length);
  return passages[idx];
}

export function getPassageById(id: string): Passage | undefined {
  return passages.find((p) => p.id === id);
}
