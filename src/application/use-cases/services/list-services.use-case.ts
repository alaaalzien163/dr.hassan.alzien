import type {
  ServiceListResult,
  ServiceStatusFilter,
} from "@/domain/entities/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";
import { sanitizeServiceSearch } from "@/domain/policies/service";

import { err, ok, type Result } from "../../result";
import { toServiceDataErrorCode, type ServiceError } from "../../service-error";
import {
  SERVICE_MAX_PAGE,
  SERVICE_PAGE_SIZE,
} from "../../validation/service";

function normalizePage(page: number): number {
  if (!Number.isFinite(page)) {
    return 1;
  }

  return Math.min(Math.max(Math.trunc(page), 1), SERVICE_MAX_PAGE);
}

export interface ListServicesInput {
  readonly search: string | null;
  readonly status: ServiceStatusFilter;
  readonly page: number;
  readonly pageSize?: number;
}

/** Server-side list, search, and status filter. Filtering happens in PostgreSQL. */
export class ListServicesUseCase {
  constructor(private readonly repository: ServiceRepository) {}

  async execute(
    input: ListServicesInput,
  ): Promise<Result<ServiceListResult, ServiceError>> {
    const search = input.search ? sanitizeServiceSearch(input.search) : "";

    try {
      return ok(
        await this.repository.list({
          search: search.length > 0 ? search : null,
          status: input.status,
          page: normalizePage(input.page),
          pageSize: input.pageSize ?? SERVICE_PAGE_SIZE,
        }),
      );
    } catch (error) {
      return err({ type: "data", code: toServiceDataErrorCode(error) });
    }
  }
}
