import type {
  AppointmentWithPatient,
} from "@/domain/entities/appointment";
import { isValidUuid } from "@/domain/policies/appointment";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";

import { err, ok, type Result } from "../../result";
import type { AppointmentError } from "../../appointment-error";
import { toAppointmentDataErrorCode } from "../../appointment-error";

export class GetAppointmentUseCase {
  constructor(private readonly appointments: AppointmentRepository) {}

  async execute(
    appointmentId: string,
  ): Promise<Result<AppointmentWithPatient, AppointmentError>> {
    if (!isValidUuid(appointmentId)) {
      return err({ type: "data", code: "not_found" });
    }

    try {
      const appointment =
        await this.appointments.findWithPatient(appointmentId);

      if (!appointment) {
        return err({ type: "data", code: "not_found" });
      }

      return ok(appointment);
    } catch (error) {
      return err({ type: "data", code: toAppointmentDataErrorCode(error) });
    }
  }
}
