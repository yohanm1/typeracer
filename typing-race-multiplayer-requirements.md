# Engineering Requirements: Multiplayer Typing Race Web App

**Document type:** Product & technical requirements (MVP scope)  
**Inspired by:** [Typeracer](https://play.typeracer.com/) — simplified two-player race with room links  
**Last updated:** 2026-04-15

---

## 1. Executive summary

Build a **new web application from scratch** where **two users** compete in a **real-time typing race** on the same passage. One user **creates a room**, receives a **shareable URL**, sends it to an opponent, and the race **starts only after both players have joined** and the host (or system) triggers start. The server is the **source of truth** for race state, timing, and results.

---

## 2. Goals and non-goals

### 2.1 Goals (MVP)

- Room creation with **unique, unguessable** join URLs.
- Exactly **two seats** per race room (host + one guest), unless product explicitly expands later.
- **Lobby** state: visible roster, “ready” or “waiting for opponent,” clear **Start** affordance when join conditions are met.
- Synchronized **race start** (same passage, same start instant server-side).
- Live **WPM / accuracy / progress** indicators (minimum: progress bar or character index; stretch: live WPM).
- **Finish detection** and a **results** screen (winner, stats per player).
- **Basic abuse resistance**: rate limits on room creation, reasonable passage length caps, disconnect handling.

### 2.2 Non-goals (MVP)

- Accounts, OAuth, profiles, Elo, or persistent history (unless explicitly added).
- Public matchmaking queue, spectators, or tournaments.
- Anti-cheat beyond server validation and sensible UX (no “macro-proof” guarantees).
- Mobile-native apps (responsive web is sufficient).
- Internationalization beyond a single UI language.

---

## 3. Personas and primary flows

### 3.1 Personas

- **Host:** Creates room, shares link, may start race when opponent joins.
- **Guest:** Opens link, joins room, waits for host to start (or auto-start policy—see §5).

### 3.2 Core user journey

1. Host opens app → **Create room** → receives `https://<app>/r/<roomId>` (or similar).
2. Host copies link; UI shows **Waiting for player 2**.
3. Guest opens link → joins as second player → both see **2/2 players** in lobby.
4. **Start race** (manual host button *or* auto-start after guest join—pick one in §5.3).
5. Countdown (optional but recommended) → passage appears locked until `T0`.
6. Both type; UI updates locally; server validates progress / completion.
7. Race ends when both finish or timeout → **results** with placement and stats.

---

## 4. Functional requirements

### 4.1 Room lifecycle


| ID  | Requirement  | Acceptance criteria                                                                                           |
| --- | ------------ | ------------------------------------------------------------------------------------------------------------- |
| R1  | Create room  | New room id generated; host is player 1; room in `lobby` state.                                               |
| R2  | Join via URL | Valid link adds user as player 2 if seat free; invalid/expired returns clear error UI.                        |
| R3  | Capacity     | Third user cannot join full room; message explains room is full.                                              |
| R4  | Room expiry  | Rooms auto-expire after configurable idle TTL (e.g. 30–60 min) or after race completion + short grace period. |
| R5  | Reconnect    | If a player disconnects **before** start, lobby reflects offline/pending; policy in §6.2.                     |
| R6  | Identity     | Display names: ephemeral (prompt on join) or auto-generated (`Racer-4821`); no login required for MVP.        |


### 4.2 Lobby and start gating


| ID  | Requirement   | Acceptance criteria                                                                                                |
| --- | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| L1  | Player list   | Both players visible with name and connection status.                                                              |
| L2  | Start gate    | Race cannot start until **two connected players** in room (or explicit solo mode—out of scope unless added).       |
| L3  | Start control | Document whether **only host** can start or **auto-start** when guest joins; implement consistently in UI and API. |
| L4  | Countdown     | Optional 3-2-1 synced countdown after start pressed; no typing before `T0`.                                        |


### 4.3 Race mechanics


| ID  | Requirement       | Acceptance criteria                                                                                                                     |
| --- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | Passage selection | Server picks passage from curated pool; same text for both players; difficulty roughly similar across MVP pool.                         |
| G2  | Input model       | User types forward only (Typeracer-style); backspace policy: **allowed with accuracy penalty** or **disallowed**—pick one and document. |
| G3  | Progress          | Server tracks authoritative **cursor index** (or validated keystream); client optimistic UI with server reconciliation.                 |
| G4  | Mistakes          | Mistyped character does not advance cursor; optional error highlighting per product choice.                                             |
| G5  | Completion        | Finish when all characters correctly entered in order; server confirms completion time.                                                 |
| G6  | Tie-breaking      | If completion times equal within server resolution, define tie rule (e.g. lower error count wins).                                      |


### 4.4 Scoring and results


| ID  | Requirement    | Acceptance criteria                                                                                     |
| --- | -------------- | ------------------------------------------------------------------------------------------------------- |
| S1  | Time           | Race time measured server-side from `T0` to valid completion.                                           |
| S2  | WPM            | Gross WPM and/or net WPM formula documented (standard: words = chars/5).                                |
| S3  | Accuracy       | `(correct keystrokes / all keystrokes) * 100` or Typeracer-like accuracy; formula fixed in spec and UI. |
| S4  | Results screen | Shows rank, times, WPM, accuracy; **Play again** creates new room or returns home.                      |


### 4.5 Real-time synchronization


| ID  | Requirement   | Acceptance criteria                                                                                         |
| --- | ------------- | ----------------------------------------------------------------------------------------------------------- |
| T1  | Transport     | **WebSocket** (recommended) or SSE + HTTP for lobby; sub-second broadcast of opponent progress.             |
| T2  | Clock sync    | Race start uses server timestamp; clients compute local offset or use server-driven countdown events.       |
| T3  | State machine | Documented states: `lobby` → `countdown` → `racing` → `finished` → `expired`. Illegal transitions rejected. |


---

## 5. Product decisions (explicit choices for engineering)

These should be **decided before implementation** and reflected in API contracts.

1. **Player count:** MVP locked to **2** per room.
2. **Start trigger:** Recommended: **host-only Start button** after guest joins (simplest UX and avoids surprise starts). Alternative: auto-start on guest join with 3s countdown.
3. **Passage source:** Static JSON/DB-backed list; rotate randomly per room.
4. **Backspace:** Recommended: **allowed**, errors counted toward accuracy, cursor may move back—**or** Typeracer-like “no advance on wrong key” only; pick one.
5. **Guest URL:** Opaque id (UUID v4 or nanoid); no sequential ids.
6. **AFK / timeout:** If race started and one player never types, optional **max race duration** ends race for fairness.

---

## 6. Edge cases and policies

### 6.1 Before race starts

- Guest joins, then disconnects: host sees **1/2** or “waiting”; room remains joinable until TTL.
- Host disconnects: guest sees **host offline**; optional “claim host” out of scope—MVP can “room closed, create new.”

### 6.2 During race

- Disconnect mid-race: options—(A) other player wins by forfeit after N seconds, (B) pause unsupported in MVP—**pick A for simplicity**.
- Tab background: timers remain server-authoritative; client may throttle animations but must not fake completion.

### 6.3 Cheating / misuse

- Client cannot send “completed” without validated progression.
- Throttle room creation per IP / fingerprint (lightweight) to reduce spam.

---

## 7. Non-functional requirements


| Area          | Target                                                                          |
| ------------- | ------------------------------------------------------------------------------- |
| Performance   | Lobby updates < 200 ms p95; typing UI 60fps local render.                       |
| Availability  | Single-region MVP acceptable; document maintenance window.                      |
| Security      | HTTPS only; WS secure (`wss://`); validate all inputs; no PII required.         |
| Privacy       | Minimal logging; no keystroke logging beyond counts/index for race validation.  |
| Accessibility | Keyboard-only usable; focus management on input; color-blind-safe error states. |
| Compatibility | Latest Chrome/Edge/Firefox/Safari (last two major versions).                    |


---

## 8. High-level architecture

### 8.1 Components

- **Static web client** (SPA): lobby UI, race UI, WS client, optimistic typing.
- **API + WS server**: room registry, match state machine, passage service, race validator, broadcaster.
- **Data store (optional for MVP):** in-memory rooms + Redis if horizontal scale needed later.

### 8.2 Suggested stack (non-binding)

Examples only—team may substitute equivalents:

- **Frontend:** React / Vue / Svelte + TypeScript.
- **Backend:** Node (Fastify/Nest) or Go; single process acceptable for MVP.
- **Real-time:** Native WebSocket or Socket.IO (be aware of fallback tradeoffs).
- **Hosting:** Any PaaS with WS support (Fly.io, Railway, Render, etc.).

### 8.3 Key API surface (illustrative)

REST (or tRPC over HTTP) for room creation; WS for everything else:

- `POST /api/rooms` → `{ roomId, wsUrl, token? }`
- `WS` messages: `join`, `player_update`, `start_race`, `countdown_tick`, `race_state`, `progress`, `finish`, `error`, `ping/pong`

Payload schemas should be versioned (`v1`) for future changes.

---

## 9. Data model (conceptual)

**Room**

- `id`, `state`, `passageId`, `createdAt`, `expiresAt`
- `players[]`: `{ id, name, role: host|guest, connected, progress, finishedAt?, stats? }`
- `race`: `{ startedAt, t0, endedAt }` (as applicable)

**Passage**

- `id`, `text`, `difficultyTag`, `language` (default `en`)

No user table required for MVP.

---

## 10. Observability and operations

- Structured logs: room lifecycle, joins, starts, finishes, errors.
- Metrics: active rooms, WS connections, race completions, average race duration.
- Health check endpoint for load balancers.

---

## 11. Testing strategy

- **Unit:** WPM/accuracy calculators, passage validator, state machine transitions.
- **Integration:** two simulated clients complete a race; disconnect forfeit path.
- **E2E (Playwright):** host + guest windows, full happy path.
- **Load (stretch):** N concurrent rooms; WS fan-out latency.

---

## 12. Milestones (suggested)

1. **M0:** Static passage + single-player typing UI (local only).
2. **M1:** Room create/join + lobby over WS.
3. **M2:** Server-synced start + progress validation + finish + results.
4. **M3:** Hardening: TTL, limits, disconnect policy, E2E, polish.

---

## 13. Open questions

1. Should **spectators** ever be allowed without accounts?
2. **Rematch** in same room vs always new room id?
3. Minimum passage length and **profanity/content** policy for passages?
4. Legal: passage licensing (use original or licensed quotes only).

---

## 14. Definition of done (MVP)

- Two browsers can complete **end-to-end** race via shared link with correct winner and plausible WPM/accuracy.
- No silent failures on full room, bad link, or disconnect.
- README documents local dev, env vars, and deployment constraints for WebSockets.

---

## References

- Typeracer (product reference): [https://play.typeracer.com/](https://play.typeracer.com/)