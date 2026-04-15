import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@typeracer/shared";

export type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Maintain a single Socket.IO connection for the lifetime of the component.
 * Returns null until the socket is connected, then returns the live socket.
 *
 * When a machineId is provided (Fly.io), it's sent as an extra header so Fly
 * routes the WebSocket to the machine that owns the room's in-memory state.
 */
export function useSocket(roomId: string): TypedSocket | null {
  const socketRef = useRef<TypedSocket | null>(null);
  const [connected, setConnected] = useState(false);

  if (!socketRef.current) {
    const machineId = sessionStorage.getItem(`machine:${roomId}`);
    const extraHeaders: Record<string, string> = {};
    if (machineId) {
      extraHeaders["fly-force-instance-id"] = machineId;
    }

    socketRef.current = io({
      autoConnect: false,
      transports: ["websocket"],
      extraHeaders,
    });
  }

  useEffect(() => {
    const socket = socketRef.current!;

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.connect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, []);

  return connected ? socketRef.current : null;
}
