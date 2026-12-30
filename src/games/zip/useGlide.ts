"use client";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

const CATCH_UP = 24; // per second: how eagerly the tip closes the gap. Higher is snappier, lower is softer
const SLOWEST = 5; // squares per second, so that the last bit doesn't crawl

/**
 * Draws the line so that its tip glides along the squares instead of jumping from one to the next.
 * `aim` lets the tip run ahead of the path towards the pointer: part of the way to a neighbouring square.
 * It draws straight to the page, once per frame and only while something moves, without rendering the board again.
 */
export function useGlide(path: number[], point: (square: number) => [number, number]) {
  const line = useRef<SVGPolylineElement>(null);
  const tip = useRef<SVGCircleElement>(null);
  const place = useRef(point);
  // `trail` holds the squares being drawn, and `at` how far along them the tip is: 2.5 is halfway from the third to the fourth
  const now = useRef({ trail: path, at: path.length - 1, goal: path, lean: 0, frame: 0, last: 0 });

  const draw = useCallback(() => {
    const { trail, at } = now.current;
    const whole = Math.min(Math.floor(at), trail.length - 1);
    const points = trail.slice(0, whole + 1).map(place.current);
    const [x, y] = points[points.length - 1];
    const next = trail[whole + 1];
    const [nx, ny] = next === undefined ? [x, y] : place.current(next);
    const part = at - whole;
    const end: [number, number] = [x + (nx - x) * part, y + (ny - y) * part];
    line.current?.setAttribute("points", [...points, end].map((p) => p.map((v) => v.toFixed(3)).join()).join(" "));
    tip.current?.setAttribute("cx", end[0].toFixed(3));
    tip.current?.setAttribute("cy", end[1].toFixed(3));
  }, []);

  const step = useCallback((time: number) => {
    const n = now.current;
    let left = Math.min(0.05, n.last ? (time - n.last) / 1000 : 1 / 60);
    n.last = time;
    // Two rounds: when the tip gets back to where the old and the new way part, it goes straight on along the new one
    for (let round = 0; round < 2; round++) {
      let shared = 0;
      while (shared < n.trail.length && n.trail[shared] === n.goal[shared]) shared++;
      const fork = shared - 1;
      if (n.at <= fork || shared === n.trail.length) n.trail = n.goal;
      const target = n.trail === n.goal ? n.goal.length - 1 - n.lean : fork;
      const gap = target - n.at;
      const reach = Math.max(Math.abs(gap) * (1 - Math.exp(-left * CATCH_UP)), SLOWEST * left);
      if (Math.abs(gap) > reach) {
        n.at += Math.sign(gap) * reach;
        break;
      }
      n.at = target;
      left *= 1 - Math.abs(gap) / Math.max(reach, 1e-6);
      if (n.trail === n.goal) {
        n.frame = 0;
        n.last = 0;
        return draw();
      }
    }
    draw();
    n.frame = requestAnimationFrame(step);
  }, [draw]);

  /** Sends the tip to the end of `goal`, or to `lean` squares short of it. */
  const aim = useCallback((goal: number[], lean = 0) => {
    const n = now.current;
    n.goal = goal;
    n.lean = lean;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Object.assign(n, { trail: goal, at: goal.length - 1 - lean });
      draw();
    } else if (!n.frame) n.frame = requestAnimationFrame(step);
  }, [draw, step]);

  useLayoutEffect(draw, [draw]);
  useEffect(() => () => {
    cancelAnimationFrame(now.current.frame);
    now.current.frame = 0;
  }, []);
  return { line, tip, aim };
}
