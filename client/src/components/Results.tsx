import { useRoom } from "../context/RoomContext.js";

export default function Results() {
  const { raceResults, myPlayerId } = useRoom();

  if (!raceResults) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-muted">Calculating results...</p>
      </div>
    );
  }

  const sorted = [...raceResults.results].sort((a, b) => a.rank - b.rank);
  const winner = sorted[0];
  const iAmWinner = winner?.playerId === myPlayerId;

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4">
      <h1 className="text-3xl font-bold">
        Type<span className="text-primary">Racer</span>
      </h1>

      <div className="bg-surface-light rounded-xl p-8 w-full max-w-lg">
        <h2 className="text-2xl font-bold text-center mb-6">
          {iAmWinner ? (
            <span className="text-correct">You won!</span>
          ) : (
            <span className="text-warning">You lost!</span>
          )}
        </h2>

        <div className="space-y-4">
          {sorted.map((result) => {
            const isMe = result.playerId === myPlayerId;
            return (
              <div
                key={result.playerId}
                className={`rounded-lg p-4 ${
                  result.rank === 1
                    ? "bg-correct/10 border border-correct/30"
                    : "bg-surface-lighter"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-lg">
                    {result.rank === 1 ? "1st" : "2nd"} — {result.name}
                    {isMe && (
                      <span className="text-text-muted ml-1">(you)</span>
                    )}
                  </span>
                  {!result.finished && (
                    <span className="text-sm text-error">DNF</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-text-muted block">WPM</span>
                    <span className="font-semibold text-lg">{result.wpm}</span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Accuracy</span>
                    <span className="font-semibold text-lg">
                      {result.accuracy}%
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block">Time</span>
                    <span className="font-semibold text-lg">
                      {result.time != null
                        ? `${(result.time / 1000).toFixed(1)}s`
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <a
          href="/"
          className="block mt-6 w-full py-3 bg-primary hover:bg-primary-dark text-white
                     font-semibold rounded-lg transition-colors text-center"
        >
          Play Again
        </a>
      </div>
    </div>
  );
}
