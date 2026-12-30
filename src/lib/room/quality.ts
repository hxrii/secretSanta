/** Watches the frame rate and gives up a little quality at a time on devices that struggle. */
const STEPS = [
  { ratio: 1.5, fps: 60 },
  { ratio: 1.15, fps: 60 },
  { ratio: 0.85, fps: 60 },
  { ratio: 0.85, fps: 30 },
];
const MOST_PIXELS = 2.4e6;
const WARM_UP = 45; // the first frames also pay for loading
const SAMPLE = 60;

export function createQuality() {
  let step = 0;
  let skip = WARM_UP;
  let seen = 0;
  let late = 0;
  let crawling = 0;
  return {
    /** Canvas pixels per page pixel. Large and 4K screens are held to a fixed budget, which antialiasing hides well. */
    ratio(width: number, height: number) {
      return Math.min(devicePixelRatio || 1, STEPS[step].ratio, Math.sqrt(MOST_PIXELS / (width * height)));
    },
    get fps() {
      return STEPS[step].fps;
    },
    /** Call with the time since the last frame and the time that was aimed for. */
    judge(gap: number, target: number): "fine" | "lower" | "stop" {
      // One long gap is a tab that was hidden. Several in a row is a device that can't draw this at all.
      crawling = gap > 400 ? crawling + 1 : 0;
      if (crawling >= 3) return "stop";
      if (gap > 1000) return "fine";
      if (skip > 0) {
        skip--;
        return "fine";
      }
      seen++;
      if (gap > target * 1.6) late++;
      if (seen < SAMPLE) return "fine";
      const struggling = late > SAMPLE * 0.5;
      seen = late = 0;
      if (!struggling) return "fine";
      if (step === STEPS.length - 1) return "stop";
      step++;
      skip = 10;
      return "lower";
    },
  };
}
