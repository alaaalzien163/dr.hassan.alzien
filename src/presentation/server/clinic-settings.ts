import "server-only";

import { cache } from "react";

import { GetClinicSettingsUseCase } from "@/application/use-cases/settings/get-clinic-settings.use-case";
import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseClinicAssetRepository } from "@/infrastructure/clinic/supabase-clinic-asset-repository";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

import { err, ok, type Result } from "@/application/result";

export interface ClinicSettingsPageData {
  readonly settings: ClinicSettings;
  readonly logoUrl: string | null;
}

const SIGNED_URL_TTL_SECONDS = 60 * 60;

export async function createClinicSettingsServices() {
  const client = await createSupabaseServerClient();

  return {
    settings: new SupabaseClinicSettingsRepository(client),
    assets: new SupabaseClinicAssetRepository(client),
  };
}

/**
 * Request-scoped loader for the settings page. It owns composition so the page
 * itself contains no database or business logic.
 */
export const loadClinicSettingsPageData = cache(
  async (): Promise<
    Result<ClinicSettingsPageData, ClinicDataErrorCode | "configuration">
  > => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createClinicSettingsServices();
      const settingsResult = await new GetClinicSettingsUseCase(
        services.settings,
      ).execute();

      if (!settingsResult.ok) {
        return err(settingsResult.error);
      }

      const logoUrl = settingsResult.value.logoPath
        ? await services.assets.createSignedUrl(
            settingsResult.value.logoPath,
            SIGNED_URL_TTL_SECONDS,
          )
        : null;

      return ok({
        settings: settingsResult.value,
        logoUrl,
      });
    } catch {
      return err("unexpected");
    }
  },
);
