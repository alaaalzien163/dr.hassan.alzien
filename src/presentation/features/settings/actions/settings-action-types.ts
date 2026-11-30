import type {
  ClinicSettingsField,
  SettingsFieldError,
  WorkingHoursField,
} from "@/application/validation/clinic-settings";

export type SettingsErrorCode =
  | "validation"
  | "unexpected"
  | "configuration"
  | "permission"
  | "network"
  | "not_found"
  | "conflict"
  | "overlap"
  | "upload_failed"
  | "logo_missing"
  | "logo_too_large"
  | "logo_type_invalid";

export type SettingsFieldErrors = Partial<
  Record<ClinicSettingsField | WorkingHoursField, SettingsFieldError>
>;

export type SettingsActionState =
  | { status: "idle" }
  | { status: "saved" }
  | {
      status: "error";
      errorCode: SettingsErrorCode;
      fieldErrors?: SettingsFieldErrors;
    };

export const initialSettingsActionState: SettingsActionState = {
  status: "idle",
};
