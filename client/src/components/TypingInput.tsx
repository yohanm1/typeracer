import { useEffect, useRef, useState, useCallback } from "react";
import { useRoom } from "../context/RoomContext.js";

interface TypingInputProps {
  passage: string;
}

/**
 * Core typing mechanic. Renders the passage with color-coded characters
 * and captures keyboard input. Wrong keys don't advance the cursor;
 * backspace removes the last typed character.
 */
export default function TypingInput({ passage }: TypingInputProps) {
  const { sendKeystroke, sendBackspace, room, myPlayerId } = useRoom();
  const containerRef = useRef<HTMLDivElement>(null);

  const me = room?.players.find((p) => p.id === myPlayerId);
  const cursorIndex = me?.progress ?? 0;

  const [localCursor, setLocalCursor] = useState(0);
  const [inputChars, setInputChars] = useState<string[]>([]);

  // Sync server cursor when it updates
  useEffect(() => {
    setLocalCursor(cursorIndex);
  }, [cursorIndex]);

  // Auto-focus on mount
  useEffect(() => {
    containerRef.current?.focus();
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (localCursor >= passage.length) return;

      if (e.key === "Backspace") {
        e.preventDefault();
        if (inputChars.length > 0) {
          setInputChars((prev) => prev.slice(0, -1));
          setLocalCursor((prev) => Math.max(0, prev - 1));
          sendBackspace();
        }
        return;
      }

      // Ignore modifier keys, function keys, etc.
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();

      const expected = passage[localCursor];
      const isCorrect = e.key === expected;

      if (isCorrect) {
        setInputChars((prev) => [...prev, e.key]);
        setLocalCursor((prev) => prev + 1);
        sendKeystroke(e.key, localCursor);
      } else {
        // Wrong key: don't advance, but still notify server for accuracy tracking
        sendKeystroke(e.key, localCursor);
      }
    },
    [localCursor, passage, inputChars.length, sendKeystroke, sendBackspace],
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="textbox"
      aria-label="Type the passage shown below"
      aria-multiline={false}
      onKeyDown={handleKeyDown}
      className="w-full bg-surface-light rounded-xl p-6 font-mono text-lg leading-relaxed
                 focus:outline-2 focus:outline-primary focus:outline-offset-2 cursor-text
                 select-none"
    >
      {passage.split("").map((char, i) => {
        let colorClass = "text-text-muted";
        if (i < localCursor) {
          colorClass = "text-correct";
        } else if (i === localCursor) {
          colorClass = "bg-primary/30 text-text";
        }

        return (
          <span key={i} className={colorClass}>
            {char}
          </span>
        );
      })}
    </div>
  );
}
