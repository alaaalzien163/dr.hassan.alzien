/**
 * Domain-level appointment failures. The presentation layer translates these
 * codes; raw database messages never reach the browser.
 *
 * `not_available` covers the ambiguous `P0002` raised by `update_appointment`,
 * which uses the same code for a missing appointment and a missing or archived
 * patient. `rules_rejected` is the generic fallback for a `P0001` assertion
 * raised without a more specific code.
 */
export type AppointmentDataErrorCode =
  | "not_found"
  | "not_available"
  | "patient_not_found"
  | "conflict"
  | "invalid_time_range"
  | "not_editable"
  | "invalid_status_transition"
  | "rules_rejected"
  | "permission"
  | "network"
  | "unexpected";

export class AppointmentDataError extends Error {
  constructor(
    readonly code: AppointmentDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "AppointmentDataError";
  }
}
