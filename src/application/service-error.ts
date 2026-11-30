import type { ServiceDataErrorCode } from "@/domain/errors/service-error";
import { ServiceDataError } from "@/domain/errors/service-error";

import type { ServiceFieldErrors } from "./validation/service";

/**
 * Application-level service catalog failure.
 *
 * `validation` carries field errors; `data` wraps a translated database or
 * network code.
 */
export type ServiceError =
  | { readonly type: "validation"; readonly fieldErrors: ServiceFieldErrors }
  | { readonly type: "data"; readonly code: ServiceDataErrorCode };

export function toServiceDataErrorCode(error: unknown): ServiceDataErrorCode {
  return error instanceof ServiceDataError ? error.code : "unexpected";
}

/**
 * Page loaders only surface database codes. A validation failure while loading
 * is unexpected, because the loader supplies already-valid input.
 */
export function toServicePageErrorCode(
  error: ServiceError,
): ServiceDataErrorCode {
  return error.type === "data" ? error.code : "unexpected";
}
