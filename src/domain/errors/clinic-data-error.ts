/**
 * Domain-level failure codes. They are translated into localized messages in
 * the presentation layer; raw Supabase errors never reach the browser.
 */
export type ClinicDataErrorCode =
  | "not_found"
  | "conflict"
  | "overlap"
  | "permission"
  | "network"
  | "storage_failed"
  | "unexpected";

export class ClinicDataError extends Error {
  constructor(
    readonly code: ClinicDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "ClinicDataError";
  }
}
