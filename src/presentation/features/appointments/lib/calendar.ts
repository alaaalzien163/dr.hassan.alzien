import type { AppointmentListItem } from "@/domain/entities/appointment";
import type { Weekday, WorkingHours } from "@/domain/entities/working-hours";
import { timeToMinutes } from "@/domain/policies/appointment";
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
 * Builds bookable slots from the clinic periods of one weekday, excluding
 * cancelled and no-show appointments because those never occupy a slot.
 *
 * A slot is only offered when the whole default duration fits inside a single
 * period, which mirrors the rule the database enforces.
 */
export function buildFreeSlots(input: {
  periods: readonly WorkingHours[];
  appointments: readonly AppointmentListItem[];
  weekday: Weekday;
  timeZone: string;
  stepMinutes?: number;
  slotMinutes?: number;
}): FreeSlot[] {
  const step = input.stepMinutes ?? SLOT_STEP_MINUTES;
  const duration = input.slotMinutes ?? SLOT_DURATION_MINUTES;

  if (step <= 0 || duration <= 0) {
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

  for (const period of input.periods) {
    if (period.weekday !== input.weekday) {
      continue;
    }

    const opens = timeToMinutes(period.opensAt);
    const closes = timeToMinutes(period.closesAt);

    if (opens === null || closes === null || closes <= opens) {
      continue;
    }

    // Busy intervals are clamped to this period so a long appointment never
    // hides the following period.
    const periodBusy = mergeIntervals(
      busy
        .filter((interval) => interval.end > opens && interval.start < closes)
        .map((interval) => ({
          start: Math.max(interval.start, opens),
          end: Math.min(interval.end, closes),
        })),
    );

    let cursor = opens;

    for (const interval of periodBusy) {
      while (cursor + duration <= interval.start) {
        slots.push({
          startTime: minutesToTime(cursor),
          endTime: minutesToTime(cursor + duration),
        });
        cursor += step;
      }

      cursor = Math.max(cursor, interval.end);
    }

    while (cursor + duration <= closes) {
      slots.push({
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + duration),
      });
      cursor += step;
    }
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
