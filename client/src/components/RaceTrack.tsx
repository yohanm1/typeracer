import { useRoom } from "../context/RoomContext.js";
import TypingInput from "./TypingInput.js";

export default function RaceTrack() {
  const { room, myPlayerId } = useRoom();
  if (!room) return null;

  const passage = room.passageText;
  const me = room.players.find((p) => p.id === myPlayerId);
  const opponent = room.players.find((p) => p.id !== myPlayerId);

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-8 gap-6 max-w-3xl mx-auto w-full">
      <h1 className="text-2xl font-bold">
        Type<span className="text-primary">Racer</span>
      </h1>

      {/* Progress bars */}
      <div className="w-full space-y-3">
        {room.players.map((player) => {
          const pct =
            passage.length > 0
              ? Math.round((player.progress / passage.length) * 100)
              : 0;
          const isMe = player.id === myPlayerId;

          return (
            <div key={player.id} className="w-full">
              <div className="flex justify-between text-sm mb-1">
                <span className={isMe ? "font-semibold" : "text-text-muted"}>
                  {player.name}
                  {isMe && " (you)"}
                </span>
                <span className="text-text-muted tabular-nums">
                  {player.wpm} WPM
                </span>
              </div>
              <div className="w-full h-3 bg-surface-lighter rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    isMe ? "bg-primary" : "bg-warning"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Typing area */}
      <TypingInput passage={passage} />

      {/* Live stats */}
      {me && (
        <div className="flex gap-8 text-sm text-text-muted">
          <span>
            WPM: <strong className="text-text">{me.wpm}</strong>
          </span>
          <span>
            Accuracy: <strong className="text-text">{me.accuracy}%</strong>
          </span>
          <span>
            Progress:{" "}
            <strong className="text-text">
              {passage.length > 0
                ? Math.round((me.progress / passage.length) * 100)
                : 0}
              %
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
