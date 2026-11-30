import type { Patient } from "@/domain/entities/patient";
import type { PatientPhotoStorage } from "@/domain/repositories/patient-photo-storage";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import {
  patientPhotoExtension,
  validatePatientPhotoUpload,
} from "../../validation/patient-photo";
import { patientIdSchema } from "../../validation/patient";

import type { PatientPhotoFailure } from "./patient-photo-types";

function buildPhotoPath(
  patientId: string,
  extension: "jpg" | "png" | "webp",
): string {
  return `patients/${patientId}/${crypto.randomUUID()}.${extension}`;
}

/**
 * Safe upload sequence:
 * 1. upload the new object under a unique path,
 * 2. persist the path,
 * 3. remove the new object if persistence fails,
 * 4. remove the previous object only after a successful persist.
 */
export class UploadPatientPhotoUseCase {
  constructor(
    private readonly repository: PatientRepository,
    private readonly storage: PatientPhotoStorage,
  ) {}

  async execute(input: {
    patientId: string;
    size: number;
    declaredType: string;
    bytes: Uint8Array;
  }): Promise<
    Result<{ patient: Patient; photoPath: string }, PatientPhotoFailure>
  > {
    if (!patientIdSchema.safeParse(input.patientId).success) {
      return err({ type: "repository", code: "not_found" });
    }

    const detected = validatePatientPhotoUpload(input);

    if (
      detected === "photo_missing" ||
      detected === "photo_too_large" ||
      detected === "photo_type_invalid"
    ) {
      return err({ type: "validation", code: detected });
    }

    let previous: Patient | null;

    try {
      previous = await this.repository.findById(input.patientId);
    } catch (error) {
      return err({ type: "repository", code: toPatientErrorCode(error) });
    }

    if (!previous) {
      return err({ type: "repository", code: "not_found" });
    }

    if (previous.archivedAt) {
      return err({ type: "repository", code: "archived" });
    }

    const path = buildPhotoPath(
      input.patientId,
      patientPhotoExtension(detected),
    );

    try {
      await this.storage.upload(path, {
        bytes: input.bytes,
        contentType: detected,
      });
    } catch (error) {
      return err({ type: "repository", code: toPatientErrorCode(error) });
    }

    let patient: Patient;

    try {
      patient = await this.repository.setPhotoPath(input.patientId, path);
    } catch (error) {
      try {
        await this.storage.remove(path);
      } catch {
        console.error("[patients] failed to remove the new photo object");
      }

      return err({ type: "repository", code: toPatientErrorCode(error) });
    }

    if (previous.photoPath && previous.photoPath !== path) {
      try {
        await this.storage.remove(previous.photoPath);
      } catch {
        // Cleanup failure must not corrupt the saved patient record.
        console.error("[patients] failed to remove the previous photo");
      }
    }

    return ok({ patient, photoPath: path });
  }
}
