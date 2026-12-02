import type { AppointmentListItem } from "@/domain/entities/appointment";
import { getZonedDateTimeParts } from "@/domain/policies/clinic-time";

export interface FreeSlot {
  readonly startTime: string;
  readonly endTime: string;
}

export interface BusyInterval {
  readonly start: number;
  readonly end: number;
}

/** Slot grid resolution and the default length offered when booking a slot. */
export const SLOT_STEP_MINUTES = 30;
export const SLOT_DURATION_MINUTES = 30;

const MINUTES_PER_DAY = 24 * 60;

function minutesToTime(minutes: number): string {
  const safe = Math.max(0, Math.min(minutes, 24 * 60 - 1));
  const hour = Math.floor(safe / 60);
  const minute = safe % 60;

  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Minutes since midnight of an instant, read in the clinic timezone. Returns
 * null when the instant or timezone is unusable.
 */
function instantToMinutes(value: string, timeZone: string): number | null {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  try {
    const parts = getZonedDateTimeParts(date, timeZone);

    return parts.hour * 60 + parts.minute;
  } catch {
    return null;
  }
}

/** Merges touching or overlapping busy intervals so free gaps are exact. */
function mergeIntervals(intervals: readonly BusyInterval[]): BusyInterval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: BusyInterval[] = [];

  for (const interval of sorted) {
    const last = merged[merged.length - 1];

    if (last && interval.start <= last.end) {
      merged[merged.length - 1] = {
        start: last.start,
        end: Math.max(last.end, interval.end),
      };
    } else {
      merged.push({ ...interval });
    }
  }

  return merged;
}

/**
 * Builds bookable slots across the whole clinic day, excluding cancelled and
 * no-show appointments because those never occupy a slot.
 *
 * The grid is a convenience only: the form accepts any date and time, and the
 * database exclusion constraint remains the final authority for overlaps.
 */
export function buildFreeSlots(input: {
  appointments: readonly AppointmentListItem[];
  timeZone: string;
  stepMinutes?: number;
  slotMinutes?: number;
}): FreeSlot[] {
  const step = input.stepMinutes ?? SLOT_STEP_MINUTES;
  const duration = input.slotMinutes ?? SLOT_DURATION_MINUTES;

  if (step <= 0 || duration <= 0 || duration >= MINUTES_PER_DAY) {
    return [];
  }

  const busy = mergeIntervals(
    input.appointments
      .filter(
        (appointment) =>
          appointment.status !== "cancelled" &&
          appointment.status !== "no_show",
      )
      .map((appointment) => {
        const start = instantToMinutes(appointment.startAt, input.timeZone);
        const end = instantToMinutes(appointment.endAt, input.timeZone);

        if (start === null || end === null || end <= start) {
          return null;
        }

        return { start, end };
      })
      .filter((interval): interval is BusyInterval => interval !== null),
  );

  const slots: FreeSlot[] = [];
  let cursor = 0;

  for (const interval of busy) {
    while (cursor + duration <= interval.start) {
      slots.push({
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + duration),
      });
      cursor += step;
    }

    cursor = Math.max(cursor, interval.end);
  }

  // The strict bound keeps the final end time at or before 23:59.
  while (cursor + duration < MINUTES_PER_DAY) {
    slots.push({
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(cursor + duration),
    });
    cursor += step;
  }

  return slots;
}

/** Clinic-local `HH:mm` of an instant, used by the week view labels. */
export function instantClockTime(
  value: string,
  timeZone: string,
): string | null {
  const minutes = instantToMinutes(value, timeZone);

  return minutes === null ? null : minutesToTime(minutes);
}
