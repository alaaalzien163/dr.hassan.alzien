import { getClinicLocalInstant } from "@/domain/policies/clinic-time";
import { isValidDateOnly } from "@/domain/policies/patient";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";

export interface ResolvedAppointmentSlot {
  readonly startAt: string;
  readonly endAt: string;
}

/**
 * Turns clinic-local date and times into UTC instants. Any date and any time of
 * day is accepted; only a real local time and a positive duration are required.
 *
 * DST gaps are rejected by `getClinicLocalInstant` instead of being shifted
 * silently, and the database's `appointments_valid_time` constraint remains the
 * final authority for the range.
 */
export async function resolveAppointmentSlot(input: {
  date: string;
  startTime: string;
  endTime: string;
  timeZone: string;
}): Promise<Result<ResolvedAppointmentSlot, AppointmentError>> {
  if (!isValidDateOnly(input.date)) {
    return err({
      type: "validation",
      fieldErrors: { date: "invalid_date" },
    });
  }

  let start: Date | null;
  let end: Date | null;

  try {
    start = getClinicLocalInstant(input.date, input.startTime, input.timeZone);
    end = getClinicLocalInstant(input.date, input.endTime, input.timeZone);
  } catch {
    return err({ type: "data", code: "unexpected" });
  }

  if (!start || !end) {
    return err({ type: "invalid_local_time" });
  }

  if (end.getTime() <= start.getTime()) {
    return err({
      type: "validation",
      fieldErrors: { endTime: "end_before_start" },
    });
  }

  return ok({
    startAt: start.toISOString(),
    endAt: end.toISOString(),
  });
}
