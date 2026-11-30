import { DashboardDataError } from "@/domain/errors/dashboard-data-error";

export function toDashboardErrorCode(error: unknown) {
  return error instanceof DashboardDataError ? error.code : "unexpected";
}
