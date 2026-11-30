import type { Patient } from "@/domain/entities/patient";
import type { PatientPhotoStorage } from "@/domain/repositories/patient-photo-storage";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import type { Result } from "../../result";

import type { PatientPhotoFailure } from "./patient-photo-types";
import { UploadPatientPhotoUseCase } from "./upload-patient-photo.use-case";

/**
 * Replacing a photo uses exactly the same safe sequence as uploading one:
 * the previous object is removed only after the new path is persisted.
 */
export class ReplacePatientPhotoUseCase {
  private readonly upload: UploadPatientPhotoUseCase;

  constructor(repository: PatientRepository, storage: PatientPhotoStorage) {
    this.upload = new UploadPatientPhotoUseCase(repository, storage);
  }

  async execute(input: {
    patientId: string;
    size: number;
    declaredType: string;
    bytes: Uint8Array;
  }): Promise<
    Result<{ patient: Patient; photoPath: string }, PatientPhotoFailure>
  > {
    return this.upload.execute(input);
  }
}
