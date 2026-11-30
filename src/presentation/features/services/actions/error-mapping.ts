import type { ServiceDataErrorCode } from "@/domain/errors/service-error";

import type { ServiceErrorCode } from "./service-action-types";

/** Database codes never include the form-level `validation` code. */
export function toServiceErrorCode(
  code: ServiceDataErrorCode,
): Exclude<ServiceErrorCode, "validation"> {
  return code;
}
