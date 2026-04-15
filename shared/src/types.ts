export type RoomState = "lobby" | "countdown" | "racing" | "finished" | "expired";
export type PlayerRole = "host" | "guest";

export interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  connected: boolean;
  /** Current cursor position in the passage (authoritative on server). */
  progress: number;
  /** Total keystrokes including mistakes. */
  totalKeystrokes: number;
  /** Correct keystrokes only. */
  correctKeystrokes: number;
  /** Server-recorded finish timestamp (ms since epoch), null if not yet finished. */
  finishedAt: number | null;
  wpm: number;
  accuracy: number;
}

export interface Race {
  startedAt: number | null;
  endedAt: number | null;
}

export interface Room {
  id: string;
  state: RoomState;
  passageId: string;
  passageText: string;
  players: Player[];
  race: Race;
  createdAt: number;
  expiresAt: number;
}

export interface Passage {
  id: string;
  text: string;
  difficulty: "easy" | "medium" | "hard";
}
