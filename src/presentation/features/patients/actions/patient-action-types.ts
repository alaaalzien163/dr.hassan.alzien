import type {
  PatientField,
  PatientFieldError,
} from "@/application/validation/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";

export type PatientErrorCode =
  | PatientDataErrorCode
  | "configuration"
  | "validation"
  | "photo_missing"
  | "photo_too_large"
  | "photo_type_invalid";

export type PatientFieldErrors = Partial<
  Record<PatientField, PatientFieldError>
>;

export type PatientActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: PatientErrorCode;
      fieldErrors?: PatientFieldErrors;
    }
  | { status: "archived" }
  | { status: "restored" }
  | { status: "photo_removed" }
  | { status: "photo_removed_cleanup_failed" };

export const initialPatientActionState: PatientActionState = {
  status: "idle",
};

export type PatientDuplicateCheckState =
  | { status: "idle" }
  | { status: "clear" }
  | {
      status: "warning";
      candidates: readonly {
        id: string;
        fullName: string;
        phone: string;
        archived: boolean;
        match: "phone" | "name_and_phone";
      }[];
    }
  | { status: "error" };
