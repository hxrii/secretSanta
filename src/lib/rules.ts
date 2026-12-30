/** Limits shared by the forms and the API. */
export const RULES = {
  usernameMin: 3,
  usernameMax: 20,
  usernamePattern: "[A-Za-z0-9_.\\-]+",
  passwordMin: 6,
  passwordMax: 100,
  messageMax: 400,
  timerLabelMax: 60,
  minDraw: 3,
} as const;
