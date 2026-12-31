/** Decides when the rare things happen, so the evening stays calm and two big moments never share the sky. */

export type Act = {
  /** Shortest and longest wait between two showings, in seconds. */
  every: [number, number];
  /** Seconds the sky belongs to this act alone. Leave out for quiet ones, which may overlap anything. */
  lasts?: number;
  play(): void;
};

const PAUSE = 5; // seconds of calm after a big moment

export function createDirector(acts: Act[], random = Math.random) {
  const wait = ([least, most]: Act["every"]) => least + random() * (most - least);
  const due = acts.map((act) => wait(act.every));
  let busy = 0;
  return (dt: number) => {
    busy -= dt;
    acts.forEach((act, i) => {
      due[i] -= dt;
      if (due[i] > 0 || (act.lasts && busy > 0)) return; // a big moment waits for its turn
      due[i] = wait(act.every);
      if (act.lasts) busy = act.lasts + PAUSE;
      act.play();
    });
  };
}
