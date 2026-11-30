import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";

import type { SettingsErrorCode } from "./settings-action-types";

export function toSettingsErrorCode(
  code: ClinicDataErrorCode,
): SettingsErrorCode {
  switch (code) {
    case "not_found":
      return "not_found";
    case "conflict":
      return "conflict";
    case "overlap":
      return "overlap";
    case "permission":
      return "permission";
    case "network":
      return "network";
    case "storage_failed":
      return "upload_failed";
    default:
      return "unexpected";
  }
}
