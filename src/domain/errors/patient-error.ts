/**
 * Domain-level patient failures. The presentation layer translates these
 * codes; raw database or storage errors never reach the browser.
 */
export type PatientDataErrorCode =
  | "not_found"
  | "archived"
  | "permission"
  | "network"
  | "storage_failed"
  | "invalid_path"
  | "unexpected";

export class PatientDataError extends Error {
  constructor(
    readonly code: PatientDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "PatientDataError";
  }
}
