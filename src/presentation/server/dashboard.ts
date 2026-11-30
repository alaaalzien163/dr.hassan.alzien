import "server-only";

import { cache } from "react";

import type { DashboardData } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import { GetDashboardUseCase } from "@/application/use-cases/dashboard/get-dashboard.use-case";
import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { SupabaseDashboardRepository } from "@/infrastructure/dashboard/supabase-dashboard-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

export type DashboardPageErrorCode =
  | "configuration"
  | "permission"
  | "network"
  | "invalid_response"
  | "unexpected";

export type DashboardPageResult =
  | { readonly status: "ready"; readonly data: DashboardData }
  | { readonly status: "timezone_required" }
  | { readonly status: "error"; readonly code: DashboardPageErrorCode };

function toPageErrorCode(code: ClinicDataErrorCode): DashboardPageErrorCode {
  if (code === "permission" || code === "network") {
    return code;
  }

  return "unexpected";
}

/**
 * Request-scoped dashboard composition.
 *
 * The settings row is read first so the clinic timezone is validated before
 * `get_dashboard_summary()` is called. Nothing here is cached across requests.
 */
export const loadDashboardPageData = cache(
  async (): Promise<DashboardPageResult> => {
    if (!readSupabaseEnv()) {
      return { status: "error", code: "configuration" };
    }

    try {
      const client = await createSupabaseServerClient();

      const settingsResult = await new GetClinicSettingsSnapshotUseCase(
        new SupabaseClinicSettingsRepository(client),
      ).execute();

      if (!settingsResult.ok) {
        return { status: "error", code: toPageErrorCode(settingsResult.error) };
      }

      const settings = settingsResult.value;

      if (!settings) {
        // A missing settings row means there is no clinic timezone yet. The
        // dashboard shows the setup state and never calls the RPC.
        return { status: "timezone_required" };
      }

      const result = await new GetDashboardUseCase(
        new SupabaseDashboardRepository(client),
      ).execute({
        timeZone: settings.timeZone,
        currencyCode: settings.currencyCode,
      });

      if (!result.ok) {
        if (result.error === "timezone_required") {
          return { status: "timezone_required" };
        }

        return { status: "error", code: result.error };
      }

      return { status: "ready", data: result.value };
    } catch {
      return { status: "error", code: "unexpected" };
    }
  },
);
