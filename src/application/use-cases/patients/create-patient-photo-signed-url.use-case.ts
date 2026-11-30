import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientPhotoStorage } from "@/domain/repositories/patient-photo-storage";
import { isValidPatientPhotoPath } from "@/domain/policies/patient";

import { err, ok, type Result } from "../../result";

export const PATIENT_PHOTO_SIGNED_URL_TTL_SECONDS = 60 * 60;

export class CreatePatientPhotoSignedUrlUseCase {
  constructor(private readonly storage: PatientPhotoStorage) {}

  async execute(path: string): Promise<Result<string, PatientDataErrorCode>> {
    if (!isValidPatientPhotoPath(path)) {
      return err("invalid_path");
    }

    try {
      const url = await this.storage.createSignedUrl(
        path,
        PATIENT_PHOTO_SIGNED_URL_TTL_SECONDS,
      );

      return url ? ok(url) : err("storage_failed");
    } catch {
      return err("storage_failed");
    }
  }
}
