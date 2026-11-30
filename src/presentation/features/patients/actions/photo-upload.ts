import "server-only";

import { UploadPatientPhotoUseCase } from "@/application/use-cases/patients/upload-patient-photo.use-case";
import type { PatientPhotoStorage } from "@/domain/repositories/patient-photo-storage";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { toPatientErrorCode } from "./error-mapping";
import type { PatientErrorCode } from "./patient-action-types";

export type PatientPhotoFormError = Exclude<PatientErrorCode, "validation">;

/**
 * Reads the optional `photo` file from a patient form and uploads it through
 * the safe use case. Returns null when the form had no file.
 */
export async function uploadPatientPhotoFromForm(input: {
  formData: FormData;
  patientId: string;
  patients: PatientRepository;
  photos: PatientPhotoStorage;
}): Promise<PatientPhotoFormError | null> {
  const file = input.formData.get("photo");

  if (
    typeof File === "undefined" ||
    !(file instanceof File) ||
    file.size === 0
  ) {
    return null;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await new UploadPatientPhotoUseCase(
    input.patients,
    input.photos,
  ).execute({
    patientId: input.patientId,
    size: file.size,
    declaredType: file.type,
    bytes,
  });

  if (result.ok) {
    return null;
  }

  return result.error.type === "validation"
    ? result.error.code
    : toPatientErrorCode(result.error.code);
}
