import type { Patient } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import { patientIdSchema } from "../../validation/patient";

/** Restoring only clears `archived_at`; nothing else is recreated or moved. */
export class RestorePatientUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(id: string): Promise<Result<Patient, PatientDataErrorCode>> {
    if (!patientIdSchema.safeParse(id).success) {
      return err("not_found");
    }

    try {
      const patient = await this.repository.findById(id);

      if (!patient) {
        return err("not_found");
      }

      if (!patient.archivedAt) {
        return ok(patient);
      }

      return ok(await this.repository.setArchivedAt(id, null));
    } catch (error) {
      return err(toPatientErrorCode(error));
    }
  }
}
