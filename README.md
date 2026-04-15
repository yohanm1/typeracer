# TypeRacer — Multiplayer Typing Race

A two-player real-time typing race web app. One player creates a room, shares the link, and both race to type a passage as fast and accurately as possible.

## Features

- Room creation with unique, unguessable URLs (nanoid)
- Real-time lobby with player roster and connection status
- Synchronized 3-2-1 countdown before race start
- Live WPM, accuracy, and progress tracking for both players
- Server-authoritative race validation (no client-side cheating)
- Disconnect forfeit after 10 seconds
- 5-minute max race duration
- Auto-expiring rooms (30-minute idle TTL)
- Results screen with placement, WPM, accuracy, and time

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, Socket.IO, TypeScript
- **Monorepo:** npm workspaces (`shared/`, `server/`, `client/`)
- **Real-time:** Socket.IO with typed events
- **Tests:** Vitest

## Getting Started

### Prerequisites

- Node.js >= 18 (20+ recommended for Tailwind v4 support)
- npm >= 9

### Install

```bash
npm install
```

### Development

Start both the server and client in development mode:

```bash
npm run dev
```

Or start them individually:

```bash
npm run dev -w server   # Express + Socket.IO on http://localhost:3001
npm run dev -w client   # Vite dev server on http://localhost:5173
```

The Vite dev server proxies `/api` and `/socket.io` requests to the Express server.

### Build for Production

```bash
npm run build
```

Then start the server, which serves the built client:

```bash
npm start -w server
```

### Run Tests

```bash
npm test
```

Tests cover:
- WPM and accuracy calculation (`shared/`)
- Room state machine transitions (`server/`)
- Race keystroke validation and backspace (`server/`)
- Room manager: create, join, expiry, socket registration (`server/`)

## Environment Variables

| Variable | Default | Description            |
| -------- | ------- | ---------------------- |
| `PORT`   | `3001`  | Server listen port     |

## Architecture

```
client (React SPA)
  │
  ├─ POST /api/rooms ─────► Express REST API
  │                           └─ creates room, returns { roomId, playerId }
  │
  └─ Socket.IO ◄──────────► Socket.IO Server
                               ├─ join / start_race / keystroke / backspace
                               ├─ room_state / countdown / race_start
                               ├─ progress_update / race_finish / error
                               └─ RoomManager (in-memory Map)
```

**Room state machine:** `lobby` → `countdown` → `racing` → `finished` → `expired`

## How It Works

1. **Host** clicks "Create Room" → POST creates a room, host navigates to `/r/:roomId`
2. **Host** shares the room URL with an opponent
3. **Guest** opens the URL → Socket.IO `join` event adds them to the room
4. **Host** clicks "Start Race" → 3-2-1 countdown broadcasts to both players
5. Both players type the passage; server validates each keystroke
6. Progress, WPM, and accuracy update in real-time for both players
7. Race ends when both finish (or timeout/disconnect) → results screen

## Deployment Notes

- WebSocket support is required (Fly.io, Railway, Render, etc.)
- In production, the Express server serves the built client from `client/dist/`
- Room data is stored in-memory; a server restart clears all active rooms
- For horizontal scaling, a shared store (e.g. Redis) would be needed for room data and Socket.IO adapter
