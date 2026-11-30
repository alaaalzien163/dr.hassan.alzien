/**
 * Service catalog domain model.
 *
 * The verified table stores the price as `numeric(12,2)`. To avoid floating
 * point arithmetic, the domain keeps money as an integer count of minor units
 * (12550 means 125.50) and only converts at the storage and display edges.
 *
 * There is no category column and no category table in the verified schema, so
 * categories are deliberately absent from this model.
 */
export const SERVICE_STATUSES = ["active", "inactive"] as const;

export type ServiceStatus = (typeof SERVICE_STATUSES)[number];

/** `all` is a filter value only; it is never written to the database. */
export type ServiceStatusFilter = "all" | ServiceStatus;

export interface Service {
  readonly id: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly descriptionAr: string | null;
  readonly descriptionEn: string | null;
  /** Integer minor units with two decimals, matching `numeric(12,2)`. */
  readonly defaultPriceMinor: number;
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ServiceListItem {
  readonly id: string;
  readonly nameAr: string;
  readonly nameEn: string;
  readonly descriptionAr: string | null;
  readonly descriptionEn: string | null;
  readonly defaultPriceMinor: number;
  readonly isActive: boolean;
  readonly updatedAt: string;
}

/**
 * Editable service fields.
 *
 * `image_path` is intentionally absent: the verified storage configuration has
 * no bucket or policy for service images, so the application never writes it.
 */
export interface ServiceInput {
  readonly nameAr: string;
  readonly nameEn: string;
  readonly descriptionAr: string | null;
  readonly descriptionEn: string | null;
  readonly defaultPriceMinor: number;
  readonly isActive: boolean;
}

export interface ServiceListQuery {
  readonly search: string | null;
  readonly status: ServiceStatusFilter;
  readonly page: number;
  readonly pageSize: number;
}

export interface ServiceListResult {
  readonly items: readonly ServiceListItem[];
  readonly total: number;
}
