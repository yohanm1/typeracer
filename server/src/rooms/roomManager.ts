import { nanoid } from "nanoid";
import type { Room, Player, PlayerRole } from "@typeracer/shared";
import {
  MAX_PLAYERS,
  ROOM_IDLE_TTL_MS,
  ROOM_FINISHED_GRACE_MS,
} from "@typeracer/shared";
import { transition } from "./stateMachine.js";
import { getRandomPassage } from "../passages/passageService.js";

const rooms = new Map<string, Room>();

/** Socket ID -> { roomId, playerId } lookup for disconnect handling. */
const socketToPlayer = new Map<string, { roomId: string; playerId: string }>();

function makePlayer(role: PlayerRole): Player {
  return {
    id: nanoid(8),
    name: `Racer-${Math.floor(1000 + Math.random() * 9000)}`,
    role,
    connected: true,
    progress: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
    finishedAt: null,
    wpm: 0,
    accuracy: 100,
  };
}

export function createRoom(): { room: Room; hostPlayer: Player } {
  const passage = getRandomPassage();
  const now = Date.now();
  const host = makePlayer("host");

  const room: Room = {
    id: nanoid(12),
    state: "lobby",
    passageId: passage.id,
    passageText: passage.text,
    players: [host],
    race: { startedAt: null, endedAt: null },
    createdAt: now,
    expiresAt: now + ROOM_IDLE_TTL_MS,
  };

  rooms.set(room.id, room);
  return { room, hostPlayer: host };
}

export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId);
}

export function deleteRoom(roomId: string): void {
  const room = rooms.get(roomId);
  if (room) {
    for (const [socketId, mapping] of socketToPlayer) {
      if (mapping.roomId === roomId) {
        socketToPlayer.delete(socketId);
      }
    }
    rooms.delete(roomId);
  }
}

/**
 * Add a guest player to the room. Returns null if the room doesn't exist,
 * isn't in lobby state, or is already full.
 */
export function joinRoom(roomId: string): { player: Player; room: Room } | null {
  const room = rooms.get(roomId);
  if (!room) return null;
  if (room.state !== "lobby") return null;
  if (room.players.length >= MAX_PLAYERS) return null;

  const guest = makePlayer("guest");
  room.players.push(guest);
  return { player: guest, room };
}

export function registerSocket(socketId: string, roomId: string, playerId: string): void {
  socketToPlayer.set(socketId, { roomId, playerId });
}

export function unregisterSocket(socketId: string): { roomId: string; playerId: string } | undefined {
  const mapping = socketToPlayer.get(socketId);
  if (mapping) {
    socketToPlayer.delete(socketId);
  }
  return mapping;
}

export function getPlayerBySocket(socketId: string): { roomId: string; playerId: string } | undefined {
  return socketToPlayer.get(socketId);
}

export function findPlayerInRoom(room: Room, playerId: string): Player | undefined {
  return room.players.find((p) => p.id === playerId);
}

export function setRoomState(room: Room, newState: Room["state"]): void {
  room.state = transition(room.state, newState);
}

export function refreshExpiry(room: Room): void {
  if (room.state === "finished") {
    room.expiresAt = Date.now() + ROOM_FINISHED_GRACE_MS;
  } else {
    room.expiresAt = Date.now() + ROOM_IDLE_TTL_MS;
  }
}

/** Check if a player currently has a live socket bound. */
export function isPlayerBound(roomId: string, playerId: string): boolean {
  for (const mapping of socketToPlayer.values()) {
    if (mapping.roomId === roomId && mapping.playerId === playerId) return true;
  }
  return false;
}

/** Return all rooms past their expiresAt. */
export function getExpiredRooms(): Room[] {
  const now = Date.now();
  const expired: Room[] = [];
  for (const room of rooms.values()) {
    if (now >= room.expiresAt) expired.push(room);
  }
  return expired;
}

export function markPlayerConnected(room: Room, playerId: string): void {
  const player = room.players.find((p) => p.id === playerId);
  if (player) player.connected = true;
}

export function markPlayerDisconnected(room: Room, playerId: string): void {
  const player = room.players.find((p) => p.id === playerId);
  if (player) player.connected = false;
}

export function allPlayersFinished(room: Room): boolean {
  return room.players.every((p) => p.finishedAt !== null);
}

/** Delete all rooms past their expiresAt. Returns count of cleaned rooms. */
export function cleanupExpiredRooms(): number {
  const now = Date.now();
  let count = 0;
  for (const [id, room] of rooms) {
    if (now >= room.expiresAt) {
      deleteRoom(id);
      count++;
    }
  }
  return count;
}

export function getRoomCount(): number {
  return rooms.size;
}

/** For testing: clear all rooms and socket mappings. */
export function _resetAll(): void {
  rooms.clear();
  socketToPlayer.clear();
}
