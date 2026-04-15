import { useRoom } from "../context/RoomContext.js";

export default function Countdown() {
  const { countdownSeconds } = useRoom();

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6">
      <h2 className="text-2xl font-semibold text-text-muted">Get ready!</h2>
      <div className="text-8xl font-bold text-primary animate-pulse tabular-nums">
        {countdownSeconds ?? "..."}
      </div>
    </div>
  );
}
