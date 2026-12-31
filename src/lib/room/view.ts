/** Converts the laptop screen's place on the page into the 3D room's measurements. */

import { MathUtils } from "three";

/** The camera looks straight ahead from here at the laptop, which stands at z = 0. */
export const EYE = 13.74;
/** World height visible at z = 0. */
export const TALL = 10;

/** Width of the tablet's border around the app. */
export const RIM = 0.13;

export type View = ReturnType<typeof measure>;

export function measure(width: number, height: number, screen: HTMLElement) {
  const unit = TALL / height;
  const halfWidth = (width * unit) / 2;
  const laptop = {
    w: screen.offsetWidth * unit,
    h: screen.offsetHeight * unit,
    /** Its bottom edge, which rests at z = 0. The rest leans back from there. */
    foot: TALL / 2 - (screen.offsetTop + screen.offsetHeight) * unit,
    tilt: MathUtils.degToRad(parseFloat(getComputedStyle(screen).getPropertyValue("--tilt")) || 0),
  };
  /** How far something at depth z must be from the centre to appear at `v`, as measured at z = 0. */
  const at = (z: number, v: number) => (v * (EYE - z)) / EYE;
  /** A spot between the laptop's edge (0) and the edge of the page (1). */
  const beside = (t: number) => laptop.w / 2 + (halfWidth - laptop.w / 2) * t;
  /** Where the tablet's top edge appears, at z = 0, to an eye at this height. The tablet leans back, so it shifts a little. */
  const edge = laptop.h + RIM + 0.03;
  const lid = (eye: number) => eye + ((laptop.foot + edge * Math.cos(laptop.tilt) - eye) * EYE) / (EYE + edge * Math.sin(laptop.tilt));
  return { halfWidth, laptop, unit, at, beside, lid, narrow: halfWidth - laptop.w / 2 < 1.2 };
}
