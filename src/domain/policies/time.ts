const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Accepts only a 24-hour `HH:mm` value (no seconds, no timezone suffix). */
export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}
