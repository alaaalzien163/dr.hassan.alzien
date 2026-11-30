import type { PatientDataErrorCode } from "@/domain/errors/patient-error";

import type { PatientErrorCode } from "./patient-action-types";

/** Database/storage codes never include the form-level `validation` code. */
export function toPatientErrorCode(
  code: PatientDataErrorCode,
): Exclude<PatientErrorCode, "validation"> {
  return code;
}
