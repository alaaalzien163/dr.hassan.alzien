/**
 * Dashboard failure codes. They are translated in the presentation layer and
 * never carry raw PostgreSQL messages.
 */
export type DashboardDataErrorCode =
  | "permission"
  | "timezone_required"
  | "network"
  | "invalid_response"
  | "unexpected";

export class DashboardDataError extends Error {
  constructor(
    readonly code: DashboardDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "DashboardDataError";
  }
}
