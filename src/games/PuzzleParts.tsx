"use client";
import { Play, RotateCcw, Undo2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useAction } from "@/lib/useAction";

/** What a timed puzzle shows first. The clock starts together with the player. */
export function PuzzleStart({ rules, move }: { rules: string[]; move: (move: unknown) => Promise<void> }) {
  const { busy, error, run } = useAction();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On small screens the button can be further down than the puzzle that replaces it
    const screen = ref.current?.closest(".game-screen");
    return () => screen?.scrollTo(0, 0);
  }, []);
  return (
    <div ref={ref} className="puzzle-start">
      <h2>How to play</h2>
      <ol>{rules.map((rule) => <li key={rule}>{rule}</li>)}</ol>
      <button className="btn primary large" disabled={busy} onClick={() => run(() => move("start"))}>
        <Play aria-hidden="true" /> Start
      </button>
      <p className="muted">The clock starts when you do. The fastest wins.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

type FootProps = { finished: boolean; solved: boolean; place: number; error: string; hint: string; canUndo: boolean; onUndo: () => void; onReset: () => void; onRetry: () => void };

/** The line of text and the buttons below a puzzle. */
export function PuzzleFoot({ finished, solved, place, error, hint, canUndo, onUndo, onReset, onRetry }: FootProps) {
  return (
    <div className="puzzle-foot">
      <p className="wordle-note" role="status">
        {finished ? (
          <>Solved! {place > 0 && <>You are <strong>number {place}</strong> on the board.</>}</>
        ) : error ? (
          <span className="error">{error}</span>
        ) : solved ? "Solved! Saving your time…" : hint}
      </p>
      {!finished && (
        <div className="puzzle-buttons">
          {solved && error ? (
            <button className="btn primary small" onClick={onRetry}>Try again</button>
          ) : (
            <>
              <button className="btn quiet small" disabled={!canUndo || solved} onClick={onUndo}><Undo2 aria-hidden="true" /> Undo</button>
              <button className="btn quiet small" disabled={!canUndo || solved} onClick={onReset}><RotateCcw aria-hidden="true" /> Start over</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
