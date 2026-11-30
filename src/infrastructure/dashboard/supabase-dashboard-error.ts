import { DashboardDataError } from "@/domain/errors/dashboard-data-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Maps PostgREST/RPC failures into the small dashboard vocabulary. Only the
 * error code is logged; no row data or credentials are ever logged.
 */
export function toDashboardDataError(
  error: SupabaseLikeError | null,
  context: string,
): DashboardDataError {
  if (!error) {
    return new DashboardDataError("unexpected");
  }

  console.error(`[${context}] database error`, error.code ?? "unknown");

  if (error.code === "42501") {
    return new DashboardDataError("permission");
  }

  if (error.code === "22023") {
    return new DashboardDataError("timezone_required");
  }

  const message = error.message ?? "";

  if (/time zone|timezone|المنطقة الزمنية/i.test(message)) {
    return new DashboardDataError("timezone_required");
  }

  if (/fetch failed|network|econn|timeout/i.test(message)) {
    return new DashboardDataError("network");
  }

  if (error.code === "PGRST202" || error.code === "PGRST204") {
    return new DashboardDataError("invalid_response");
  }

  return new DashboardDataError("unexpected");
}
