import type { PatientAppointment } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import { patientIdSchema } from "../../validation/patient";

export const PATIENT_HISTORY_LIMIT = 50;

export class GetPatientAppointmentHistoryUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(
    patientId: string,
  ): Promise<Result<PatientAppointment[], PatientDataErrorCode>> {
    if (!patientIdSchema.safeParse(patientId).success) {
      return err("not_found");
    }

    try {
      return ok(
        await this.repository.listAppointments(
          patientId,
          PATIENT_HISTORY_LIMIT,
        ),
      );
    } catch (error) {
      return err(toPatientErrorCode(error));
    }
  }
}
