import type { Server, Socket } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PlayerResult,
  Room,
  Player,
} from "@typeracer/shared";
import {
  COUNTDOWN_SECONDS,
  MAX_RACE_DURATION_MS,
  DISCONNECT_FORFEIT_MS,
  MAX_PLAYERS,
} from "@typeracer/shared";
import {
  getRoom,
  joinRoom,
  registerSocket,
  unregisterSocket,
  findPlayerInRoom,
  setRoomState,
  refreshExpiry,
  getPlayerBySocket,
  isPlayerBound,
  getRoomCount,
} from "./rooms/roomManager.js";
import { processKeystroke, processBackspace } from "./rooms/raceValidator.js";
import { log } from "./logger.js";

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;

const raceTimers = new Map<string, ReturnType<typeof setTimeout>>();
const forfeitTimers = new Map<string, ReturnType<typeof setTimeout>>();

function roomChannel(roomId: string): string {
  return `room:${roomId}`;
}

/** Hide passage text in lobby so clients can't peek before the race starts. */
function sanitizeRoomForLobby(room: Room): Room {
  return { ...room, passageText: "" };
}

function buildResults(room: Room): PlayerResult[] {
  const all = [...room.players];

  all.sort((a, b) => {
    if (a.finishedAt != null && b.finishedAt == null) return -1;
    if (a.finishedAt == null && b.finishedAt != null) return 1;
    if (a.finishedAt != null && b.finishedAt != null) {
      if (a.finishedAt !== b.finishedAt) return a.finishedAt - b.finishedAt;
      const errA = a.totalKeystrokes - a.correctKeystrokes;
      const errB = b.totalKeystrokes - b.correctKeystrokes;
      return errA - errB;
    }
    return b.progress - a.progress;
  });

  return all.map((p, i) => ({
    playerId: p.id,
    name: p.name,
    rank: i + 1,
    time: p.finishedAt && room.race.startedAt ? p.finishedAt - room.race.startedAt : null,
    wpm: p.wpm,
    accuracy: p.accuracy,
    finished: p.finishedAt != null,
  }));
}

function endRace(io: TypedIO, room: Room): void {
  if (room.state === "finished") return;

  setRoomState(room, "finished");
  room.race.endedAt = Date.now();
  refreshExpiry(room);

  const timer = raceTimers.get(room.id);
  if (timer) {
    clearTimeout(timer);
    raceTimers.delete(room.id);
  }

  const results = buildResults(room);
  io.to(roomChannel(room.id)).emit("race_finish", { results });
  log("race_finished", { roomId: room.id });
}

function checkRaceComplete(io: TypedIO, room: Room): void {
  if (room.players.every((p) => p.finishedAt != null)) {
    endRace(io, room);
  }
}

function startCountdown(io: TypedIO, room: Room): void {
  setRoomState(room, "countdown");
  let seconds = COUNTDOWN_SECONDS;

  log("countdown_started", { roomId: room.id });

  const tick = () => {
    io.to(roomChannel(room.id)).emit("countdown", { seconds });

    if (seconds === 0) {
      setRoomState(room, "racing");
      const t0 = Date.now();
      room.race.startedAt = t0;

      io.to(roomChannel(room.id)).emit("race_start", {
        passage: room.passageText,
        t0,
      });

      log("race_started", { roomId: room.id, t0 });

      const maxTimer = setTimeout(() => {
        if (room.state === "racing") {
          log("race_timeout", { roomId: room.id });
          endRace(io, room);
        }
      }, MAX_RACE_DURATION_MS);
      raceTimers.set(room.id, maxTimer);
      return;
    }

    seconds--;
    setTimeout(tick, 1000);
  };

  tick();
}

function cancelForfeit(roomId: string, playerId: string): void {
  const key = `${roomId}:${playerId}`;
  const ft = forfeitTimers.get(key);
  if (ft) {
    clearTimeout(ft);
    forfeitTimers.delete(key);
  }
}

export function registerHandlers(io: TypedIO): void {
  io.on("connection", (socket: TypedSocket) => {
    log("ws_connect", { socketId: socket.id });

    socket.on("join", ({ roomId, playerId: claimedPlayerId, playerName }) => {
      log("join_attempt", { socketId: socket.id, roomId, claimedPlayerId: claimedPlayerId ?? null, roomCount: getRoomCount() });
      const room = getRoom(roomId);
      if (!room) {
        log("join_failed_not_found", { socketId: socket.id, roomId, roomCount: getRoomCount() });
        socket.emit("error", { message: "Room not found or has expired.", code: "ROOM_NOT_FOUND" });
        return;
      }

      if (room.state === "expired") {
        socket.emit("error", { message: "This room has expired.", code: "ROOM_EXPIRED" });
        return;
      }

      // Reconnect: socket already mapped to a player in this room
      const existingMapping = getPlayerBySocket(socket.id);
      if (existingMapping && existingMapping.roomId === roomId) {
        const player = findPlayerInRoom(room, existingMapping.playerId);
        if (player) {
          player.connected = true;
          socket.join(roomChannel(roomId));
          socket.emit("room_state", {
            room: room.state === "lobby" ? sanitizeRoomForLobby(room) : room,
            yourPlayerId: player.id,
          });
          socket.to(roomChannel(roomId)).emit("player_joined", { player });
          cancelForfeit(roomId, player.id);
          return;
        }
      }

      // Host reconnect via playerId from POST /api/rooms response
      if (claimedPlayerId) {
        const claimed = findPlayerInRoom(room, claimedPlayerId);
        if (claimed && !isPlayerBound(roomId, claimed.id)) {
          claimed.connected = true;
          if (playerName) claimed.name = playerName.slice(0, 20);
          registerSocket(socket.id, roomId, claimed.id);
          socket.join(roomChannel(roomId));
          refreshExpiry(room);
          socket.emit("room_state", {
            room: room.state === "lobby" ? sanitizeRoomForLobby(room) : room,
            yourPlayerId: claimed.id,
          });
          socket.to(roomChannel(roomId)).emit("player_joined", { player: claimed });
          cancelForfeit(roomId, claimed.id);
          log("player_reconnected", { roomId, playerId: claimed.id });
          return;
        }
      }

      // Guest joining for the first time
      if (room.state !== "lobby") {
        socket.emit("error", { message: "Race already in progress.", code: "RACE_IN_PROGRESS" });
        return;
      }

      if (room.players.length >= MAX_PLAYERS) {
        socket.emit("error", { message: "Room is full.", code: "ROOM_FULL" });
        return;
      }

      const result = joinRoom(roomId);
      if (!result) {
        socket.emit("error", { message: "Could not join room.", code: "JOIN_FAILED" });
        return;
      }

      const { player } = result;
      if (playerName) player.name = playerName.slice(0, 20);

      registerSocket(socket.id, roomId, player.id);
      socket.join(roomChannel(roomId));
      refreshExpiry(room);

      socket.emit("room_state", {
        room: sanitizeRoomForLobby(room),
        yourPlayerId: player.id,
      });

      socket.to(roomChannel(roomId)).emit("player_joined", { player });
      log("player_joined", { roomId, playerId: player.id, name: player.name });
    });

    socket.on("start_race", ({ roomId }) => {
      const room = getRoom(roomId);
      if (!room) return;

      const mapping = getPlayerBySocket(socket.id);
      if (!mapping) return;

      const player = findPlayerInRoom(room, mapping.playerId);
      if (!player || player.role !== "host") {
        socket.emit("error", { message: "Only the host can start the race.", code: "NOT_HOST" });
        return;
      }

      if (room.state !== "lobby") {
        socket.emit("error", { message: "Race already started.", code: "ALREADY_STARTED" });
        return;
      }

      const connectedCount = room.players.filter((p) => p.connected).length;
      if (connectedCount < MAX_PLAYERS) {
        socket.emit("error", { message: "Need two players to start.", code: "NOT_ENOUGH_PLAYERS" });
        return;
      }

      startCountdown(io, room);
    });

    socket.on("keystroke", ({ roomId, char, index }) => {
      const room = getRoom(roomId);
      if (!room || room.state !== "racing" || !room.race.startedAt) return;

      const mapping = getPlayerBySocket(socket.id);
      if (!mapping) return;

      const player = findPlayerInRoom(room, mapping.playerId);
      if (!player || player.finishedAt != null) return;

      const correct = processKeystroke(
        player,
        room.passageText,
        char,
        index,
        room.race.startedAt,
      );

      io.to(roomChannel(roomId)).emit("progress_update", {
        playerId: player.id,
        progress: player.progress,
        wpm: player.wpm,
        accuracy: player.accuracy,
      });

      if (player.finishedAt != null) {
        log("player_finished", { roomId, playerId: player.id, wpm: player.wpm });
        checkRaceComplete(io, room);
      }
    });

    socket.on("backspace", ({ roomId }) => {
      const room = getRoom(roomId);
      if (!room || room.state !== "racing") return;

      const mapping = getPlayerBySocket(socket.id);
      if (!mapping) return;

      const player = findPlayerInRoom(room, mapping.playerId);
      if (!player || player.finishedAt != null) return;

      processBackspace(player);

      io.to(roomChannel(roomId)).emit("progress_update", {
        playerId: player.id,
        progress: player.progress,
        wpm: player.wpm,
        accuracy: player.accuracy,
      });
    });

    socket.on("disconnect", () => {
      const mapping = unregisterSocket(socket.id);
      if (!mapping) return;

      const { roomId, playerId } = mapping;
      const room = getRoom(roomId);
      if (!room) return;

      const player = findPlayerInRoom(room, playerId);
      if (!player) return;

      player.connected = false;
      io.to(roomChannel(roomId)).emit("player_left", { playerId });
      log("player_disconnected", { roomId, playerId });

      if (room.state === "racing") {
        const forfeitKey = `${roomId}:${playerId}`;
        const timer = setTimeout(() => {
          forfeitTimers.delete(forfeitKey);
          const currentRoom = getRoom(roomId);
          if (!currentRoom || currentRoom.state !== "racing") return;

          const p = findPlayerInRoom(currentRoom, playerId);
          if (p && !p.connected && !p.finishedAt) {
            log("player_forfeit", { roomId, playerId });
            endRace(io, currentRoom);
          }
        }, DISCONNECT_FORFEIT_MS);
        forfeitTimers.set(forfeitKey, timer);
      }
    });
  });
}
