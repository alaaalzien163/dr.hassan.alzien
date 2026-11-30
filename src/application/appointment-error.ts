import type { AppointmentDataErrorCode } from "@/domain/errors/appointment-error";
import { AppointmentDataError } from "@/domain/errors/appointment-error";

import type { AppointmentFieldErrors } from "./validation/appointment";

/**
 * Application-level appointment failure.
 *
 * `validation` carries field errors, `invalid_local_time` marks a wall clock
 * that does not exist in the clinic timezone (DST gap), and `data` wraps a
 * translated database or network code.
 */
export type AppointmentError =
  | { readonly type: "validation"; readonly fieldErrors: AppointmentFieldErrors }
  | { readonly type: "invalid_local_time" }
  | { readonly type: "data"; readonly code: AppointmentDataErrorCode };

export function toAppointmentDataErrorCode(
  error: unknown,
): AppointmentDataErrorCode {
  return error instanceof AppointmentDataError ? error.code : "unexpected";
}

/**
 * Page loaders only surface database codes. A validation or DST failure while
 * loading is unexpected, because the loader supplies already-valid input.
 */
export function toAppointmentPageErrorCode(
  error: AppointmentError,
): AppointmentDataErrorCode {
  return error.type === "data" ? error.code : "unexpected";
}
