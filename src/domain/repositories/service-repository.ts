import type {
  Service,
  ServiceInput,
  ServiceListQuery,
  ServiceListResult,
} from "@/domain/entities/service";

/**
 * Service catalog persistence contract.
 *
 * There is deliberately no `delete` method. The verified grants give
 * `authenticated` only SELECT/INSERT/UPDATE on `services`, so a permanent
 * delete is not an authorized operation; deactivation is the removal path.
 *
 * `update` requires the `updated_at` value the editor loaded. Implementations
 * must treat a missing row as a concurrency conflict.
 */
export interface ServiceRepository {
  list(query: ServiceListQuery): Promise<ServiceListResult>;
  /** Cheap head-count used for the "active services" total. */
  countActive(): Promise<number>;
  findById(id: string): Promise<Service | null>;
  create(input: ServiceInput): Promise<Service>;
  update(
    id: string,
    input: ServiceInput,
    expectedUpdatedAt: string,
  ): Promise<Service>;
  setActive(id: string, isActive: boolean): Promise<Service>;
}
