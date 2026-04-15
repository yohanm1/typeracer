import type { Player, Room } from "./types.js";

/**
 * Socket.IO events sent from client to server.
 */
export interface ClientToServerEvents {
  join: (payload: { roomId: string; playerId?: string; playerName?: string }) => void;
  start_race: (payload: { roomId: string }) => void;
  keystroke: (payload: { roomId: string; char: string; index: number }) => void;
  backspace: (payload: { roomId: string }) => void;
}

/**
 * Socket.IO events sent from server to client.
 */
export interface ServerToClientEvents {
  room_state: (payload: RoomStatePayload) => void;
  player_joined: (payload: { player: Player }) => void;
  player_left: (payload: { playerId: string }) => void;
  countdown: (payload: { seconds: number }) => void;
  race_start: (payload: { passage: string; t0: number }) => void;
  progress_update: (payload: ProgressUpdatePayload) => void;
  race_finish: (payload: RaceFinishPayload) => void;
  error: (payload: { message: string; code: string }) => void;
}

export interface RoomStatePayload {
  room: Room;
  yourPlayerId: string;
}

export interface ProgressUpdatePayload {
  playerId: string;
  progress: number;
  wpm: number;
  accuracy: number;
}

export interface RaceFinishPayload {
  results: PlayerResult[];
}

export interface PlayerResult {
  playerId: string;
  name: string;
  rank: number;
  time: number | null;
  wpm: number;
  accuracy: number;
  finished: boolean;
}
