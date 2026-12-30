"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { PuzzleFoot, PuzzleStart } from "../PuzzleParts";
import type { BoardProps } from "../types";
import { useSolution } from "../useSolution";
import { canStep, isSolved, type ZipBoard as Puzzle, type ZipView } from "./board";
import { useGlide } from "./useGlide";

const RULES = [
  "Draw one line, starting at 1.",
  "Visit the numbers in order and finish on the last one.",
  "Fill every square. The line can't cross itself or a wall.",
];

export function ZipBoard(props: BoardProps<ZipView>) {
  const { board } = props.view;
  if (!board) return <PuzzleStart rules={RULES} move={props.move} />;
  return <Zip key={props.round} {...props} board={board} />;
}

const RETRACE = 4; // squares

/**
 * Leads the path towards a square: straight ahead as far as allowed, round one corner if the pointer cut it,
 * or back to it if it was already visited.
 * Pressing on any visited square goes back to it. While dragging, only the newest squares count, so that
 * brushing past an older part of the line doesn't undo it.
 */
function lead(board: Puzzle, path: number[], to: number, dragging: boolean) {
  const visited = path.indexOf(to);
  if (visited >= 0) return dragging && visited < path.length - RETRACE ? path : path.slice(0, visited + 1);
  const { size } = board;
  let next = path;
  for (;;) {
    const at = next[next.length - 1];
    if (at === to) return next;
    const across = (to % size) - (at % size);
    const down = Math.floor(to / size) - Math.floor(at / size);
    if (across && down) {
      if (Math.abs(across) > 1 || Math.abs(down) > 1) return next;
      const corner = [at + across, at + down * size].find((c) => canStep(board, next, c) && canStep(board, [...next, c], to));
      return corner === undefined ? next : [...next, corner, to];
    }
    const step = at + (across ? Math.sign(across) : Math.sign(down) * size);
    if (!canStep(board, next, step)) return next;
    next = [...next, step];
  }
}

const CELL = 10; // drawing units per square

function Zip({ board, view, finished, place, move }: BoardProps<ZipView> & { board: Puzzle }) {
  const { solution, save, error } = useSolution(view.path, move);
  const path = finished ? view.path : solution;
  const { size, numbers, walls } = board;
  const solved = isSolved(board, path);
  const locked = finished || solved;
  const grid = useRef<SVGSVGElement>(null);
  /** The newest path. Several pointer events can arrive before the next render. */
  const latest = useRef(path);
  const dragging = useRef(false);

  const x = (square: number) => (square % size) * CELL + CELL / 2;
  const y = (square: number) => Math.floor(square / size) * CELL + CELL / 2;
  const { line, tip, aim } = useGlide(path, (square) => [x(square), y(square)]);

  useEffect(() => grid.current?.focus({ preventScroll: true }), []);
  // After undo, the arrow keys and so on. During a drag, `follow` aims more precisely.
  useLayoutEffect(() => {
    if (!dragging.current) aim(path);
  }, [aim, path]);

  function go(next: number[]) {
    if (next.length === latest.current.length && next.at(-1) === latest.current.at(-1)) return;
    latest.current = next;
    save(next, !isSolved(board, next));
  }

  function follow(e: React.PointerEvent, pressed = false) {
    if (!dragging.current || isSolved(board, latest.current)) return;
    const points = e.nativeEvent.getCoalescedEvents?.() ?? [];
    let next = latest.current;
    for (const { clientX, clientY } of points.length ? points : [e]) {
      // Asking the page what is under the pointer works on the tilted tablet too
      const square = document.elementFromPoint(clientX, clientY)?.getAttribute("data-square");
      if (square) next = lead(board, next, Number(square), !pressed);
    }
    go(next);
    lean(next, e);
  }

  /** The tip follows the pointer inside a square too, along whichever way the line could go from there. */
  function lean(now: number[], { clientX, clientY }: React.PointerEvent) {
    const at = now[now.length - 1];
    const box = grid.current?.querySelector(`[data-square="${at}"]`)?.getBoundingClientRect();
    if (!box || isSolved(board, now)) return aim(now);
    const across = (clientX - box.x) / box.width - 0.5;
    const down = (clientY - box.y) / box.height - 0.5;
    const sideways = Math.abs(across) > Math.abs(down);
    const far = Math.min(0.5, Math.abs(sideways ? across : down));
    const to = at + (sideways ? Math.sign(across) : Math.sign(down) * size);
    if (to === now[now.length - 2]) aim(now, far);
    else if (canStep(board, now, to)) aim([...now, to], 1 - far);
    else aim(now);
  }

  function drop() {
    if (!dragging.current) return;
    dragging.current = false;
    aim(latest.current);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[e.key];
    if (locked || (!step && e.key !== "Backspace")) return;
    e.preventDefault();
    const now = latest.current;
    if (!step) return go(now.length > 1 ? now.slice(0, -1) : now);
    const to = now[now.length - 1] + step;
    if (to === now[now.length - 2]) go(now.slice(0, -1));
    else if (canStep(board, now, to)) go([...now, to]);
  }

  const squares = Array.from({ length: size ** 2 }, (_, i) => i);
  const reached = numbers.filter((square) => path.includes(square)).length;
  const hint = path.length === 1
    ? "Drag from 1, or use the arrow keys."
    : reached === numbers.length ? "Some squares are still empty."
    : `${path.length} of ${size ** 2} squares. Next number: ${reached + 1}.`;

  return (
    <div className="puzzle">
      <svg
        ref={grid}
        className="zip-grid"
        viewBox={`-1 -1 ${size * CELL + 2} ${size * CELL + 2}`}
        role="group"
        aria-label={`Zip, ${size} by ${size} squares. Use the arrow keys to draw the line.`}
        tabIndex={finished ? undefined : 0}
        data-solved={solved}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (locked) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          follow(e, true);
        }}
        onPointerMove={(e) => follow(e)}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        {squares.map((i) => (
          <rect key={i} data-square={i} data-on={path.includes(i)} x={(i % size) * CELL} y={Math.floor(i / size) * CELL} width={CELL} height={CELL} />
        ))}
        <polyline ref={line} className="zip-line" />
        {walls.map(([a, b]) => {
          const [cx, cy] = [(x(a) + x(b)) / 2, (y(a) + y(b)) / 2];
          const upright = y(a) === y(b);
          return <line key={`${a}-${b}`} className="zip-wall" x1={cx - (upright ? 0 : CELL / 2)} x2={cx + (upright ? 0 : CELL / 2)} y1={cy - (upright ? CELL / 2 : 0)} y2={cy + (upright ? CELL / 2 : 0)} />;
        })}
        {numbers.map((square, i) => (
          <g key={square} className="zip-number" data-on={path.includes(square)}>
            <circle cx={x(square)} cy={y(square)} r="3.1" />
            <text x={x(square)} y={y(square)} dy=".36em">{i + 1}</text>
          </g>
        ))}
        <circle ref={tip} className="zip-tip" r="1" />
      </svg>
      <PuzzleFoot
        finished={finished} solved={solved} place={place} error={error} hint={hint} canUndo={path.length > 1}
        onUndo={() => go(latest.current.slice(0, -1))}
        onReset={() => go([numbers[0]])}
        onRetry={() => save(latest.current)}
      />
    </div>
  );
}
