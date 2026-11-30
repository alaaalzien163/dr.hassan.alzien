import type { AppointmentStatus } from "../entities/appointment";
import {
  APPOINTMENT_STATUSES,
  BLOCKING_APPOINTMENT_STATUSES,
  FINAL_APPOINTMENT_STATUSES,
} from "../entities/appointment";
import type { Weekday, WorkingHours } from "../entities/working-hours";
import { isValidDateOnly } from "./patient";
import { isValidTime } from "./working-hours";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isAppointmentStatus(
  value: unknown,
): value is AppointmentStatus {
  return (
    typeof value === "string" &&
    (APPOINTMENT_STATUSES as readonly string[]).includes(value)
  );
}

export function isBlockingStatus(status: AppointmentStatus): boolean {
  return (BLOCKING_APPOINTMENT_STATUSES as readonly string[]).includes(status);
}

export function isFinalStatus(status: AppointmentStatus): boolean {
  return (FINAL_APPOINTMENT_STATUSES as readonly string[]).includes(status);
}

/**
 * `update_appointment` only accepts scheduled or confirmed appointments, and
 * `set_appointment_status` refuses to leave any other status.
 */
export function isEditableStatus(status: AppointmentStatus): boolean {
  return !isFinalStatus(status);
}

/**
 * Transitions implemented by `set_appointment_status` for an editable
 * appointment: confirmed, completed, cancelled, no_show. Returning to
 * `scheduled` is not supported by the RPC and is never offered here.
 */
export function allowedStatusTransitions(
  current: AppointmentStatus,
): AppointmentStatus[] {
  if (!isEditableStatus(current)) {
    return [];
  }

  return ["confirmed", "completed", "cancelled", "no_show"].filter(
    (status): status is AppointmentStatus => status !== current,
  );
}

/** Optional free text becomes NULL instead of an empty string. */
export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/** 24-hour `HH:mm` to minutes since midnight, or null when malformed. */
export function timeToMinutes(value: string): number | null {
  if (!isValidTime(value)) {
    return null;
  }

  const [hour, minute] = value.split(":").map(Number);

  return hour * 60 + minute;
}

export function weekdayOfDateOnly(dateOnly: string): Weekday | null {
  if (!isValidDateOnly(dateOnly)) {
    return null;
  }

  const [year, month, day] = dateOnly.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1, day)).getUTCDay() as Weekday;
}

/**
 * The database only stores one-day working periods, so an appointment must fit
 * entirely inside a single period of its own weekday. Days without periods are
 * closed. A period ending exactly at closing time is allowed.
 */
export function findContainingWorkingPeriod(
  periods: readonly WorkingHours[],
  weekday: Weekday,
  startTime: string,
  endTime: string,
): WorkingHours | undefined {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  if (start === null || end === null || end <= start) {
    return undefined;
  }

  return periods.find((period) => {
    if (period.weekday !== weekday) {
      return false;
    }

    const opens = timeToMinutes(period.opensAt);
    const closes = timeToMinutes(period.closesAt);

    if (opens === null || closes === null) {
      return false;
    }

    return opens <= start && end <= closes;
  });
}

export function isWithinWorkingHours(
  periods: readonly WorkingHours[],
  weekday: Weekday,
  startTime: string,
  endTime: string,
): boolean {
  return Boolean(findContainingWorkingPeriod(periods, weekday, startTime, endTime));
}

/** Duration in whole minutes, or null when the range is invalid. */
export function appointmentDurationMinutes(
  startAt: string,
  endAt: string,
): number | null {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return null;
  }

  return Math.round((end - start) / 60_000);
}

/** Half-open overlap test: `[aStart, aEnd)` against `[bStart, bEnd)`. */
export function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}
