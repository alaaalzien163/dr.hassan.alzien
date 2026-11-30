import {
  WEEKDAYS,
  type Weekday,
  type WorkingHours,
  type WorkingHoursInput,
} from "../entities/working-hours";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isWeekday(value: unknown): value is Weekday {
  return (
    typeof value === "number" &&
    (WEEKDAYS as readonly number[]).includes(value)
  );
}

/** Accepts only a 24-hour `HH:mm` value (no seconds, no timezone suffix). */
export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

/**
 * `HH:mm` values can be compared lexicographically because they are zero
 * padded. Returns a negative number when `a` is earlier than `b`.
 */
export function compareTimes(a: string, b: string): number {
  return a.localeCompare(b, "en");
}

export function isChronologicalRange(opensAt: string, closesAt: string): boolean {
  return isValidTime(opensAt) && isValidTime(closesAt) && closesAt > opensAt;
}

function rangesOverlap(
  first: Pick<WorkingHoursInput, "opensAt" | "closesAt">,
  second: Pick<WorkingHoursInput, "opensAt" | "closesAt">,
): boolean {
  return first.opensAt < second.closesAt && second.opensAt < first.closesAt;
}

/**
 * Returns the existing period that conflicts with the candidate, if any.
 * The database trigger remains the final authority; this check only produces a
 * clearer, localized message before the write.
 */
export function findOverlappingPeriod(
  candidate: WorkingHoursInput,
  existing: readonly WorkingHours[],
  ignoreId?: string,
): WorkingHours | undefined {
  return existing.find(
    (period) =>
      period.id !== ignoreId &&
      period.weekday === candidate.weekday &&
      rangesOverlap(candidate, period),
  );
}

export function sortWorkingHours(
  periods: readonly WorkingHours[],
): WorkingHours[] {
  return [...periods].sort((a, b) => {
    if (a.weekday !== b.weekday) {
      return a.weekday - b.weekday;
    }

    return compareTimes(a.opensAt, b.opensAt);
  });
}
