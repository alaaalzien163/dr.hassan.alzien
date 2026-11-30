import type { Patient } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientPhotoStorage } from "@/domain/repositories/patient-photo-storage";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import { patientIdSchema } from "../../validation/patient";

/**
 * Clearing the path in PostgreSQL always happens before the object is removed.
 * A storage cleanup failure is reported but never rolls back the record.
 */
export class RemovePatientPhotoUseCase {
  constructor(
    private readonly repository: PatientRepository,
    private readonly storage: PatientPhotoStorage,
  ) {}

  async execute(
    patientId: string,
  ): Promise<
    Result<
      { patient: Patient; cleanupFailed: boolean },
      PatientDataErrorCode
    >
  > {
    if (!patientIdSchema.safeParse(patientId).success) {
      return err("not_found");
    }

    let patient: Patient | null;

    try {
      patient = await this.repository.findById(patientId);
    } catch (error) {
      return err(toPatientErrorCode(error));
    }

    if (!patient) {
      return err("not_found");
    }

    if (patient.archivedAt) {
      return err("archived");
    }

    if (!patient.photoPath) {
      return ok({ patient, cleanupFailed: false });
    }

    const previousPath = patient.photoPath;
    let updated: Patient;

    try {
      updated = await this.repository.setPhotoPath(patientId, null);
    } catch (error) {
      return err(toPatientErrorCode(error));
    }

    let cleanupFailed = false;

    try {
      await this.storage.remove(previousPath);
    } catch {
      cleanupFailed = true;
      console.error("[patients] failed to remove the photo after clearing path");
    }

    return ok({ patient: updated, cleanupFailed });
  }
}
