import { useRoom } from "../context/RoomContext.js";
import { MAX_PLAYERS } from "@typeracer/shared";

export default function Lobby() {
  const { room, myPlayerId, startRace } = useRoom();
  if (!room) return null;

  const me = room.players.find((p) => p.id === myPlayerId);
  const isHost = me?.role === "host";
  const canStart = room.players.filter((p) => p.connected).length === MAX_PLAYERS;
  const roomUrl = `${window.location.origin}/r/${room.id}`;

  function copyLink() {
    navigator.clipboard.writeText(roomUrl);
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4">
      <h1 className="text-3xl font-bold">
        Type<span className="text-primary">Racer</span>
      </h1>

      <div className="bg-surface-light rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Lobby</h2>

        <div className="space-y-3 mb-6">
          {room.players.map((player) => (
            <div
              key={player.id}
              className="flex items-center justify-between bg-surface-lighter
                         rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    player.connected ? "bg-correct" : "bg-error"
                  }`}
                />
                <span className="font-medium">
                  {player.name}
                  {player.id === myPlayerId && (
                    <span className="text-text-muted ml-1">(you)</span>
                  )}
                </span>
              </div>
              <span className="text-sm text-text-muted capitalize">
                {player.role}
              </span>
            </div>
          ))}

          {room.players.length < MAX_PLAYERS && (
            <div
              className="flex items-center justify-center bg-surface-lighter
                         rounded-lg px-4 py-3 border-2 border-dashed border-surface-lighter
                         text-text-muted"
            >
              Waiting for opponent...
            </div>
          )}
        </div>

        <div className="mb-6">
          <label className="text-sm text-text-muted block mb-1">
            Share this link with your opponent:
          </label>
          <div className="flex gap-2">
            <input
              readOnly
              value={roomUrl}
              className="flex-1 bg-surface rounded px-3 py-2 text-sm font-mono
                         text-text border border-surface-lighter
                         focus:outline-none focus:border-primary"
              onFocus={(e) => e.target.select()}
            />
            <button
              onClick={copyLink}
              className="px-4 py-2 bg-surface-lighter hover:bg-surface rounded
                         text-sm font-medium transition-colors cursor-pointer"
            >
              Copy
            </button>
          </div>
        </div>

        {isHost && (
          <button
            onClick={startRace}
            disabled={!canStart}
            className="w-full py-3 bg-primary hover:bg-primary-dark text-white
                       font-semibold rounded-lg transition-colors disabled:opacity-40
                       disabled:cursor-not-allowed cursor-pointer
                       focus:outline-2 focus:outline-offset-2 focus:outline-primary"
          >
            {canStart ? "Start Race" : "Waiting for opponent to join..."}
          </button>
        )}

        {!isHost && (
          <p className="text-center text-text-muted">
            Waiting for the host to start the race...
          </p>
        )}
      </div>
    </div>
  );
}
