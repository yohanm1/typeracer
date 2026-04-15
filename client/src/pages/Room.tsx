import { useParams } from "react-router-dom";
import { RoomProvider, useRoom } from "../context/RoomContext.js";
import Lobby from "../components/Lobby.js";
import Countdown from "../components/Countdown.js";
import RaceTrack from "../components/RaceTrack.js";
import Results from "../components/Results.js";

function RoomContent() {
  const { state, error } = useRoom();

  // Only show a blocking error when we have no room state at all
  // (e.g. room not found, room expired). Transient errors are ignored
  // once we've loaded room state.
  if (!state && error) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="bg-surface-light rounded-xl p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold text-error mb-2">Error</h2>
          <p className="text-text-muted">{error}</p>
          <a
            href="/"
            className="inline-block mt-4 px-6 py-2 bg-primary hover:bg-primary-dark
                       text-white rounded-lg transition-colors"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-muted text-lg">Connecting...</p>
      </div>
    );
  }

  switch (state) {
    case "lobby":
      return <Lobby />;
    case "countdown":
      return <Countdown />;
    case "racing":
      return <RaceTrack />;
    case "finished":
      return <Results />;
    default:
      return (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-text-muted">Room has expired.</p>
        </div>
      );
  }
}

export default function Room() {
  const { roomId } = useParams<{ roomId: string }>();

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-error">Invalid room link.</p>
      </div>
    );
  }

  return (
    <RoomProvider roomId={roomId}>
      <RoomContent />
    </RoomProvider>
  );
}
