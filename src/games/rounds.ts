const HOUR = 3_600_000;

/** Rounds are counted in fixed steps from a shared starting point, so they change for everyone at the same moment. */
export const roundAt = (ms: number, hours: number) => Math.floor(ms / (hours * HOUR));
export const roundEnd = (round: number, hours: number) => new Date((round + 1) * hours * HOUR);
