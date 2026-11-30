import "server-only";

import { cache } from "react";

import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { GetServiceUseCase } from "@/application/use-cases/services/get-service.use-case";
import { ListServicesUseCase } from "@/application/use-cases/services/list-services.use-case";
import { err, ok, type Result } from "@/application/result";
import type { ServiceListParams } from "@/application/validation/service";
import type {
  Service,
  ServiceListItem,
  ServiceStatusFilter,
} from "@/domain/entities/service";
import type { ServiceDataErrorCode } from "@/domain/errors/service-error";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseServiceRepository } from "@/infrastructure/services/supabase-service-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

export type ServicePageErrorCode = ServiceDataErrorCode | "configuration";

export async function createServiceServices() {
  const client = await createSupabaseServerClient();

  return {
    services: new SupabaseServiceRepository(client),
    settings: new SupabaseClinicSettingsRepository(client),
  };
}

export interface ServicesListPageData {
  readonly items: readonly ServiceListItem[];
  readonly total: number;
  readonly activeTotal: number;
  readonly status: ServiceStatusFilter;
  readonly page: number;
  readonly pageSize: number;
  readonly search: string | null;
  readonly currencyCode: string | null;
  readonly timeZone: string;
}

export const loadServicesListPageData = cache(
  async (
    input: ServiceListParams,
  ): Promise<Result<ServicesListPageData, ServicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createServiceServices();
      const listResult = await new ListServicesUseCase(services.services).execute(
        input,
      );

      if (!listResult.ok) {
        return err(
          listResult.error.type === "data"
            ? listResult.error.code
            : "unexpected",
        );
      }

      const [activeTotal, settingsResult] = await Promise.all([
        services.services.countActive(),
        new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
      ]);
      const settings = settingsResult.ok ? settingsResult.value : null;

      return ok({
        items: listResult.value.items,
        total: listResult.value.total,
        activeTotal,
        status: input.status,
        page: input.page,
        pageSize: input.pageSize,
        search: input.search,
        currencyCode: settings?.currencyCode ?? null,
        timeZone: settings?.timeZone ?? "UTC",
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface ServiceDetailsPageData {
  readonly service: Service;
  readonly currencyCode: string | null;
  readonly timeZone: string;
}

export const loadServiceDetailsPageData = cache(
  async (
    serviceId: string,
  ): Promise<Result<ServiceDetailsPageData, ServicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createServiceServices();
      const serviceResult = await new GetServiceUseCase(
        services.services,
      ).execute(serviceId);

      if (!serviceResult.ok) {
        return err(
          serviceResult.error.type === "data"
            ? serviceResult.error.code
            : "unexpected",
        );
      }

      const settingsResult = await new GetClinicSettingsSnapshotUseCase(
        services.settings,
      ).execute();
      const settings = settingsResult.ok ? settingsResult.value : null;

      return ok({
        service: serviceResult.value,
        currencyCode: settings?.currencyCode ?? null,
        timeZone: settings?.timeZone ?? "UTC",
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface ServiceFormOptions {
  readonly currencyCode: string | null;
}

/** Currency hint for the create form; no service row is needed. */
export const loadServiceFormOptions = cache(
  async (): Promise<Result<ServiceFormOptions, ServicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createServiceServices();
      const settingsResult = await new GetClinicSettingsSnapshotUseCase(
        services.settings,
      ).execute();
      const settings = settingsResult.ok ? settingsResult.value : null;

      return ok({ currencyCode: settings?.currencyCode ?? null });
    } catch {
      return err("unexpected");
    }
  },
);

export interface ServiceEditPageData {
  readonly service: Service;
  readonly currencyCode: string | null;
}

export const loadServiceEditPageData = cache(
  async (
    serviceId: string,
  ): Promise<Result<ServiceEditPageData, ServicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createServiceServices();
      const serviceResult = await new GetServiceUseCase(
        services.services,
      ).execute(serviceId);

      if (!serviceResult.ok) {
        return err(
          serviceResult.error.type === "data"
            ? serviceResult.error.code
            : "unexpected",
        );
      }

      const settingsResult = await new GetClinicSettingsSnapshotUseCase(
        services.settings,
      ).execute();
      const settings = settingsResult.ok ? settingsResult.value : null;

      return ok({
        service: serviceResult.value,
        currencyCode: settings?.currencyCode ?? null,
      });
    } catch {
      return err("unexpected");
    }
  },
);
