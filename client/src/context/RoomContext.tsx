import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type {
  Room,
  RoomState,
  Player,
  RaceFinishPayload,
  ProgressUpdatePayload,
} from "@typeracer/shared";
import { useSocket, type TypedSocket } from "../hooks/useSocket.js";

interface RoomContextValue {
  socket: TypedSocket | null;
  room: Room | null;
  state: RoomState | null;
  myPlayerId: string | null;
  error: string | null;
  countdownSeconds: number | null;
  raceResults: RaceFinishPayload | null;
  startRace: () => void;
  sendKeystroke: (char: string, index: number) => void;
  sendBackspace: () => void;
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function useRoom(): RoomContextValue {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom must be used inside RoomProvider");
  return ctx;
}

export function RoomProvider({
  roomId,
  children,
}: {
  roomId: string;
  children: ReactNode;
}) {
  const socket = useSocket(roomId);
  const [room, setRoom] = useState<Room | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [raceResults, setRaceResults] = useState<RaceFinishPayload | null>(null);

  useEffect(() => {
    if (!socket) return;

    socket.on("room_state", ({ room: r, yourPlayerId }) => {
      setRoom(r);
      setMyPlayerId(yourPlayerId);
      setError(null);
    });

    socket.on("player_joined", ({ player }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        const exists = prev.players.some((p) => p.id === player.id);
        return {
          ...prev,
          players: exists
            ? prev.players.map((p) => (p.id === player.id ? player : p))
            : [...prev.players, player],
        };
      });
    });

    socket.on("player_left", ({ playerId }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, connected: false } : p,
          ),
        };
      });
    });

    socket.on("countdown", ({ seconds }) => {
      setCountdownSeconds(seconds);
      if (seconds > 0) {
        setRoom((prev) => (prev ? { ...prev, state: "countdown" } : prev));
      }
    });

    socket.on("race_start", ({ passage, t0 }) => {
      setCountdownSeconds(null);
      setRoom((prev) =>
        prev
          ? {
              ...prev,
              state: "racing",
              passageText: passage,
              race: { ...prev.race, startedAt: t0 },
            }
          : prev,
      );
    });

    socket.on("progress_update", (payload: ProgressUpdatePayload) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === payload.playerId
              ? {
                  ...p,
                  progress: payload.progress,
                  wpm: payload.wpm,
                  accuracy: payload.accuracy,
                }
              : p,
          ),
        };
      });
    });

    socket.on("race_finish", (payload) => {
      setRaceResults(payload);
      setRoom((prev) => (prev ? { ...prev, state: "finished" } : prev));
    });

    socket.on("error", ({ message }) => {
      setError(message);
    });

    const storedPlayerId = sessionStorage.getItem(`player:${roomId}`);
    socket.emit("join", {
      roomId,
      ...(storedPlayerId ? { playerId: storedPlayerId } : {}),
    });

    return () => {
      socket.off("room_state");
      socket.off("player_joined");
      socket.off("player_left");
      socket.off("countdown");
      socket.off("race_start");
      socket.off("progress_update");
      socket.off("race_finish");
      socket.off("error");
    };
  }, [socket, roomId]);

  const startRace = useCallback(() => {
    socket?.emit("start_race", { roomId });
  }, [socket, roomId]);

  const sendKeystroke = useCallback(
    (char: string, index: number) => {
      socket?.emit("keystroke", { roomId, char, index });
    },
    [socket, roomId],
  );

  const sendBackspace = useCallback(() => {
    socket?.emit("backspace", { roomId });
  }, [socket, roomId]);

  const state = room?.state ?? null;

  return (
    <RoomContext.Provider
      value={{
        socket,
        room,
        state,
        myPlayerId,
        error,
        countdownSeconds,
        raceResults,
        startRace,
        sendKeystroke,
        sendBackspace,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}
