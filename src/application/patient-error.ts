import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import { PatientDataError } from "@/domain/errors/patient-error";

export function toPatientErrorCode(error: unknown): PatientDataErrorCode {
  return error instanceof PatientDataError ? error.code : "unexpected";
}
