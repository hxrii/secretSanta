"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { PuzzleFoot, PuzzleStart } from "../PuzzleParts";
import type { BoardProps } from "../types";
import { useSolution } from "../useSolution";
import { canMerge, isSolved, possible, replay, SIZE, type Merge, type SumbreakView, type Tiles } from "./board";

const RULES = [
  "Drag a number onto the same number next to it to add them up.",
  "The square you dragged from becomes a dead spot.",
  "Keep going until only one number is left.",
];

export function SumbreakBoard(props: BoardProps<SumbreakView>) {
  const { tiles } = props.view;
  if (!tiles) return <PuzzleStart rules={RULES} move={props.move} />;
  return <Sumbreak key={props.round} {...props} first={tiles} />;
}

const GLIDE = "cubic-bezier(.25, .8, .3, 1)";
const SPRING = "cubic-bezier(.25, 1.35, .45, 1)"; // slightly past its place, then back
/** Larger numbers carry more of the favourite colour. */
const level = (n: number) => Math.min(7, Math.log2(n));

function Sumbreak({ first, view, finished, place, move }: BoardProps<SumbreakView> & { first: Tiles }) {
  const { solution, save, error } = useSolution(view.merges, move);
  const merges = finished ? view.merges : solution;
  const tiles = replay(first, merges) ?? first;
  const solved = isSolved(tiles);
  const locked = finished || solved;
  const [chosen, setChosen] = useState<number | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: number; x: number; y: number; dx: number; dy: number; to: number | null } | null>(null);
  const dragged = useRef(false); // tells the click that follows a drag apart from a real one
  const before = useRef({ merges, tiles });
  const [landed, setLanded] = useState<number | null>(null); // where the newest sum swells into view

  const square = (i: number) => board.current?.querySelector<HTMLElement>(`[data-square="${i}"]`);

  /** After every change, the number that moved glides there, from wherever it was let go. */
  useLayoutEffect(() => {
    const was = before.current;
    if (was.merges === merges) return; // some other render, perhaps in the middle of a drag
    before.current = { merges, tiles };
    const released = drag.current;
    drag.current = null;
    const added = merges.length - was.merges.length;
    const moved = added === 1 ? merges.at(-1) : added === -1 ? was.merges.at(-1) : null;
    if (!moved || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [from, to] = moved.map(square);
    if (!from || !to || !air.current) return;
    const dx = to.offsetLeft - from.offsetLeft;
    const dy = to.offsetTop - from.offsetTop;
    if (added === -1) {
      from.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 260, easing: GLIDE });
      return;
    }
    // The square it left is already a dead spot, so a copy makes the trip
    const copy = document.createElement("span");
    copy.className = "sum";
    copy.textContent = String(was.tiles[moved[0]]);
    copy.style.cssText = `left:${from.offsetLeft}px;top:${from.offsetTop}px;width:${from.offsetWidth}px;height:${from.offsetHeight}px;--level:${level(was.tiles[moved[0]])}`;
    air.current.append(copy);
    const start = released ? `${released.dx}px ${released.dy}px` : "0 0";
    copy.animate(
      [{ translate: start, scale: released ? 1.07 : 1 }, { translate: `${dx}px ${dy}px`, scale: 1, opacity: 1, offset: 0.8 }, { translate: `${dx}px ${dy}px`, opacity: 0 }],
      { duration: 210, easing: GLIDE, fill: "forwards" },
    ).finished.finally(() => copy.remove());
  });

  function add(from: number, to: number) {
    setChosen(null);
    setLanded(to);
    save([...merges, [from, to]]);
  }

  function takeBack(next: Merge[]) {
    setChosen(null);
    setLanded(null);
    save(next);
  }

  function onClick(i: number) {
    if (dragged.current || locked) return;
    if (chosen !== null && canMerge(tiles, chosen, i)) add(chosen, i);
    else setChosen(chosen === i ? null : i);
  }

  /** The equal neighbour under the pointer, or the one it is clearly heading for. */
  function targetOf(from: number, e: React.PointerEvent, dx: number, dy: number, size: number) {
    // The dragged tile lets the pointer through, so this finds the square below it
    const under = Number(document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-square]")?.getAttribute("data-square") ?? -1);
    if (canMerge(tiles, from, under)) return under;
    const sideways = Math.abs(dx) > Math.abs(dy);
    const far = Math.abs(sideways ? dx : dy) / size;
    const heading = from + (sideways ? Math.sign(dx) : Math.sign(dy) * SIZE);
    return far > 0.4 && far < 1.5 && canMerge(tiles, from, heading) ? heading : null;
  }

  /** Straight to the page rather than through a render, so the tile stays right under the finger. */
  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    const d = drag.current;
    if (!d) return;
    // The tablet leans back, so a pixel on it isn't quite a pixel on the screen
    const flat = board.current!;
    const seen = flat.getBoundingClientRect();
    d.dx = ((e.clientX - d.x) * flat.offsetWidth) / seen.width;
    d.dy = ((e.clientY - d.y) * flat.offsetHeight) / seen.height;
    if (!dragged.current) {
      if (Math.hypot(d.dx, d.dy) < 6) return;
      dragged.current = true;
      e.currentTarget.dataset.dragging = "true";
      setChosen(null);
    }
    e.currentTarget.style.translate = `${d.dx}px ${d.dy}px`;
    const to = targetOf(d.from, e, d.dx, d.dy, e.currentTarget.offsetWidth);
    if (to === d.to) return;
    if (d.to !== null) delete square(d.to)?.dataset.over;
    if (to !== null) square(to)!.dataset.over = "true";
    d.to = to;
  }

  function onPointerUp(e: React.PointerEvent<HTMLElement>, cancelled = false) {
    const d = drag.current;
    const tile = e.currentTarget;
    if (!d) return;
    if (d.to !== null) delete square(d.to)?.dataset.over;
    if (dragged.current) {
      delete tile.dataset.dragging;
      tile.style.translate = "";
      if (d.to !== null && !cancelled) return add(d.from, d.to); // the effect above lands it
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tile.animate([{ translate: `${d.dx}px ${d.dy}px`, zIndex: 2 }, { translate: "0 0", zIndex: 2 }], { duration: 340, easing: SPRING });
      }
    }
    drag.current = null;
  }

  const left = tiles.filter(Boolean).length;
  const hint = !possible(tiles).length ? "No equal neighbours left. Undo, or start over."
    : chosen !== null ? "Now choose the same number next to it."
    : `${left} numbers left. Drag, or tap two equal neighbours.`;

  return (
    <div className="puzzle">
      <div ref={board} className="sums" role="group" aria-label="Sumbreak board" style={{ "--size": SIZE } as React.CSSProperties} data-solved={solved}>
        {tiles.map((n, i) =>
          n === 0 ? <span key={i} data-square={i} className="dead" /> : (
            <button
              key={i}
              className="sum"
              data-square={i}
              aria-label={`${n}, row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}`}
              aria-pressed={chosen === i}
              disabled={locked}
              data-match={chosen !== null && canMerge(tiles, chosen, i)}
              style={{ "--level": level(n) } as React.CSSProperties}
              onClick={() => onClick(i)}
              onPointerDown={(e) => {
                dragged.current = false;
                if (locked || !e.isPrimary || e.button) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { from: i, x: e.clientX, y: e.clientY, dx: 0, dy: 0, to: null };
              }}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={(e) => onPointerUp(e, true)}
            >
              <b key={n} data-landed={landed === i} data-was={n / 2}><span>{n}</span></b>
            </button>
          ),
        )}
        <div ref={air} className="air" aria-hidden="true" />
      </div>
      <PuzzleFoot
        finished={finished} solved={solved} place={place} error={error} hint={hint} canUndo={merges.length > 0}
        onUndo={() => takeBack(merges.slice(0, -1))}
        onReset={() => takeBack([])}
        onRetry={() => save(merges)}
      />
    </div>
  );
}
