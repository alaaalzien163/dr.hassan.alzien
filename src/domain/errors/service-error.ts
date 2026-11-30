/**
 * Domain-level service catalog failures. The presentation layer translates
 * these codes; raw PostgREST or network errors never reach the browser.
 *
 * `conflict` means an optimistic concurrency check failed: the row changed
 * after the edit form was loaded.
 */
export type ServiceDataErrorCode =
  | "not_found"
  | "conflict"
  | "permission"
  | "invalid_data"
  | "network"
  | "unexpected";

export class ServiceDataError extends Error {
  constructor(
    readonly code: ServiceDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "ServiceDataError";
  }
}
