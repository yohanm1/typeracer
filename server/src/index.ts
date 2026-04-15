import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ClientToServerEvents, ServerToClientEvents } from "@typeracer/shared";
import { createRoom, getExpiredRooms, deleteRoom, getRoomCount } from "./rooms/roomManager.js";
import { createRoomLimiter } from "./middleware/rateLimit.js";
import { registerHandlers } from "./socketHandlers.js";
import { log } from "./logger.js";

const PORT = parseInt(process.env.PORT || "3001", 10);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

// Serve static client build in production
const clientDist = path.resolve(__dirname, "../../client/dist");
app.use(express.static(clientDist));

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: { origin: "*" },
});

const FLY_MACHINE_ID = process.env.FLY_MACHINE_ID ?? null;

app.post("/api/rooms", createRoomLimiter, (_req, res) => {
  const { room, hostPlayer } = createRoom();
  log("room_created", { roomId: room.id, playerId: hostPlayer.id });
  res.json({
    roomId: room.id,
    playerId: hostPlayer.id,
    ...(FLY_MACHINE_ID ? { machineId: FLY_MACHINE_ID } : {}),
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", rooms: getRoomCount() });
});

// SPA fallback — serve index.html for client-side routes
app.get("/{*splat}", (_req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});

registerHandlers(io);

// Room expiry sweep every 60s
setInterval(() => {
  const expired = getExpiredRooms();
  for (const room of expired) {
    log("room_expired", { roomId: room.id });
    io.to(`room:${room.id}`).emit("error", {
      message: "Room has expired.",
      code: "ROOM_EXPIRED",
    });
    deleteRoom(room.id);
  }
}, 60_000);

httpServer.listen(PORT, () => {
  log("server_started", { port: PORT });
  console.log(`Server listening on http://localhost:${PORT}`);
});
