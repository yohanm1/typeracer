import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Home() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function createRoom() {
    setLoading(true);
    try {
      const res = await fetch("/api/rooms", { method: "POST" });
      if (!res.ok) throw new Error("Failed to create room");
      const { roomId, playerId, machineId } = await res.json();
      sessionStorage.setItem(`player:${roomId}`, playerId);
      if (machineId) sessionStorage.setItem(`machine:${roomId}`, machineId);
      navigate(`/r/${roomId}`);
    } catch {
      setLoading(false);
      alert("Could not create room. Is the server running?");
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4">
      <div className="text-center">
        <h1 className="text-5xl font-bold tracking-tight mb-2">
          Type<span className="text-primary">Racer</span>
        </h1>
        <p className="text-text-muted text-lg">
          Challenge a friend to a real-time typing race
        </p>
      </div>

      <button
        onClick={createRoom}
        disabled={loading}
        className="px-8 py-3 bg-primary hover:bg-primary-dark text-white font-semibold
                   rounded-lg text-lg transition-colors disabled:opacity-50 cursor-pointer
                   disabled:cursor-not-allowed focus:outline-2 focus:outline-offset-2
                   focus:outline-primary"
      >
        {loading ? "Creating..." : "Create Room"}
      </button>
    </div>
  );
}
