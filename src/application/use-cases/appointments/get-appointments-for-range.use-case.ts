import type { AppointmentListItem } from "@/domain/entities/appointment";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";

/** Bounded read for the day and week calendar views. */
export class GetAppointmentsForRangeUseCase {
  constructor(private readonly appointments: AppointmentRepository) {}

  async execute(
    fromIso: string,
    toIso: string,
    limit: number,
  ): Promise<Result<AppointmentListItem[], AppointmentError>> {
    if (fromIso >= toIso) {
      return ok([]);
    }

    try {
      return ok(await this.appointments.listRange(fromIso, toIso, limit));
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
