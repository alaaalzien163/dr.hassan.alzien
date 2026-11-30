import type { PatientDataErrorCode } from "@/domain/errors/patient-error";

import type { PatientPhotoValidationError } from "../../validation/patient-photo";

export type PatientPhotoFailure =
  | { type: "validation"; code: PatientPhotoValidationError }
  | { type: "repository"; code: PatientDataErrorCode };
