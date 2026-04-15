import { describe, it, expect, beforeEach } from "vitest";
import {
  createRoom,
  getRoom,
  joinRoom,
  deleteRoom,
  setRoomState,
  findPlayerInRoom,
  markPlayerConnected,
  markPlayerDisconnected,
  allPlayersFinished,
  registerSocket,
  unregisterSocket,
  getPlayerBySocket,
  isPlayerBound,
  getExpiredRooms,
  cleanupExpiredRooms,
  refreshExpiry,
  getRoomCount,
  _resetAll,
} from "./roomManager.js";

beforeEach(() => {
  _resetAll();
});

describe("createRoom", () => {
  it("creates a room in lobby state with one host player", () => {
    const { room, hostPlayer } = createRoom();
    expect(room.state).toBe("lobby");
    expect(room.players).toHaveLength(1);
    expect(hostPlayer.role).toBe("host");
    expect(hostPlayer.connected).toBe(true);
    expect(room.passageText.length).toBeGreaterThan(0);
  });

  it("generates unique room IDs", () => {
    const a = createRoom();
    const b = createRoom();
    expect(a.room.id).not.toBe(b.room.id);
  });

  it("is retrievable by ID", () => {
    const { room } = createRoom();
    expect(getRoom(room.id)).toBe(room);
  });

  it("increments room count", () => {
    expect(getRoomCount()).toBe(0);
    createRoom();
    expect(getRoomCount()).toBe(1);
    createRoom();
    expect(getRoomCount()).toBe(2);
  });
});

describe("joinRoom", () => {
  it("adds a guest to a lobby room", () => {
    const { room } = createRoom();
    const result = joinRoom(room.id);
    expect(result).not.toBeNull();
    expect(result!.player.role).toBe("guest");
    expect(result!.room.players).toHaveLength(2);
  });

  it("returns null when room is full", () => {
    const { room } = createRoom();
    joinRoom(room.id);
    expect(joinRoom(room.id)).toBeNull();
  });

  it("returns null for non-existent room", () => {
    expect(joinRoom("non-existent")).toBeNull();
  });

  it("returns null when room is not in lobby state", () => {
    const { room } = createRoom();
    joinRoom(room.id);
    setRoomState(room, "countdown");
    expect(joinRoom(room.id)).toBeNull();
  });
});

describe("deleteRoom", () => {
  it("removes room from store", () => {
    const { room } = createRoom();
    deleteRoom(room.id);
    expect(getRoom(room.id)).toBeUndefined();
    expect(getRoomCount()).toBe(0);
  });

  it("cleans up socket mappings for deleted room", () => {
    const { room, hostPlayer } = createRoom();
    registerSocket("sock-1", room.id, hostPlayer.id);
    deleteRoom(room.id);
    expect(getPlayerBySocket("sock-1")).toBeUndefined();
  });
});

describe("setRoomState", () => {
  it("transitions lobby to countdown", () => {
    const { room } = createRoom();
    setRoomState(room, "countdown");
    expect(room.state).toBe("countdown");
  });

  it("throws on invalid transition", () => {
    const { room } = createRoom();
    expect(() => setRoomState(room, "racing")).toThrow();
  });
});

describe("player connection tracking", () => {
  it("marks player disconnected and reconnected", () => {
    const { room, hostPlayer } = createRoom();
    markPlayerDisconnected(room, hostPlayer.id);
    expect(hostPlayer.connected).toBe(false);

    markPlayerConnected(room, hostPlayer.id);
    expect(hostPlayer.connected).toBe(true);
  });
});

describe("allPlayersFinished", () => {
  it("returns false when not all players finished", () => {
    const { room } = createRoom();
    joinRoom(room.id);
    expect(allPlayersFinished(room)).toBe(false);
  });

  it("returns true when all players finished", () => {
    const { room } = createRoom();
    joinRoom(room.id);
    for (const p of room.players) {
      p.finishedAt = Date.now();
    }
    expect(allPlayersFinished(room)).toBe(true);
  });
});

describe("socket registration", () => {
  it("registers and retrieves socket mapping", () => {
    registerSocket("sock-1", "room-1", "player-1");
    expect(getPlayerBySocket("sock-1")).toEqual({
      roomId: "room-1",
      playerId: "player-1",
    });
  });

  it("unregisters socket mapping", () => {
    registerSocket("sock-1", "room-1", "player-1");
    const result = unregisterSocket("sock-1");
    expect(result).toEqual({ roomId: "room-1", playerId: "player-1" });
    expect(getPlayerBySocket("sock-1")).toBeUndefined();
  });

  it("returns undefined for unknown socket", () => {
    expect(getPlayerBySocket("unknown")).toBeUndefined();
    expect(unregisterSocket("unknown")).toBeUndefined();
  });
});

describe("isPlayerBound", () => {
  it("returns true when player has a socket", () => {
    registerSocket("sock-1", "room-1", "player-1");
    expect(isPlayerBound("room-1", "player-1")).toBe(true);
  });

  it("returns false when player has no socket", () => {
    expect(isPlayerBound("room-1", "player-1")).toBe(false);
  });

  it("returns false after socket is unregistered", () => {
    registerSocket("sock-1", "room-1", "player-1");
    unregisterSocket("sock-1");
    expect(isPlayerBound("room-1", "player-1")).toBe(false);
  });
});

describe("expiry", () => {
  it("getExpiredRooms finds rooms past their TTL", () => {
    const { room } = createRoom();
    room.expiresAt = Date.now() - 1000;
    expect(getExpiredRooms()).toContain(room);
  });

  it("cleanupExpiredRooms removes expired rooms", () => {
    const { room } = createRoom();
    room.expiresAt = Date.now() - 1000;
    const count = cleanupExpiredRooms();
    expect(count).toBe(1);
    expect(getRoom(room.id)).toBeUndefined();
  });

  it("keeps rooms that have not expired", () => {
    const { room } = createRoom();
    room.expiresAt = Date.now() + 999999;
    expect(cleanupExpiredRooms()).toBe(0);
    expect(getRoom(room.id)).toBeDefined();
  });

  it("refreshExpiry extends TTL for active rooms", () => {
    const { room } = createRoom();
    room.expiresAt = 0;
    refreshExpiry(room);
    expect(room.expiresAt).toBeGreaterThan(Date.now() - 1000);
  });
});

describe("findPlayerInRoom", () => {
  it("finds existing player", () => {
    const { room, hostPlayer } = createRoom();
    expect(findPlayerInRoom(room, hostPlayer.id)).toBe(hostPlayer);
  });

  it("returns undefined for unknown player", () => {
    const { room } = createRoom();
    expect(findPlayerInRoom(room, "nope")).toBeUndefined();
  });
});
