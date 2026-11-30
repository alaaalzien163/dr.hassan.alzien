import type { Weekday } from "@/domain/entities/working-hours";
import {
  findContainingWorkingPeriod,
  weekdayOfDateOnly,
} from "@/domain/policies/appointment";
import { getClinicLocalInstant } from "@/domain/policies/clinic-time";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";

export interface ResolvedAppointmentSlot {
  readonly startAt: string;
  readonly endAt: string;
  readonly weekday: Weekday;
}

/**
 * Turns clinic-local date and times into UTC instants and applies the
 * working-hours rule that the database also enforces: the whole appointment
 * must fit inside a single period of that weekday, and a day without periods is
 * closed.
 *
 * This is a pre-check only; `private.assert_appointment_within_hours` inside the
 * RPC remains the final authority.
 */
export async function resolveAppointmentSlot(input: {
  date: string;
  startTime: string;
  endTime: string;
  timeZone: string;
  workingHours: WorkingHoursRepository;
}): Promise<Result<ResolvedAppointmentSlot, AppointmentError>> {
  const weekday = weekdayOfDateOnly(input.date);

  if (weekday === null) {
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

  let periods;

  try {
    periods = await input.workingHours.listAll();
  } catch (error) {
    return err({ type: "data", code: toAppointmentDataErrorCode(error) });
  }

  if (
    !findContainingWorkingPeriod(
      periods,
      weekday,
      input.startTime,
      input.endTime,
    )
  ) {
    return err({ type: "data", code: "outside_working_hours" });
  }

  return ok({
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    weekday,
  });
}
