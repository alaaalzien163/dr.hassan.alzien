import type {
  Service,
  ServiceListItem,
} from "@/domain/entities/service";
import { ServiceDataError } from "@/domain/errors/service-error";
import { SERVICE_PRICE_MAX_MINOR } from "@/domain/policies/service";

export interface ServiceRowLike {
  id?: unknown;
  name_ar?: unknown;
  name_en?: unknown;
  description_ar?: unknown;
  description_en?: unknown;
  default_price?: unknown;
  is_active?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
}

function invalid(): never {
  throw new ServiceDataError("unexpected");
}

function requireString(value: unknown): string {
  return typeof value === "string" ? value : invalid();
}

function optionalString(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return typeof value === "string" ? value : invalid();
}

function requireBoolean(value: unknown): boolean {
  return typeof value === "boolean" ? value : invalid();
}

/**
 * Reads `numeric(12,2)` without multiplying a float. PostgREST may serialise
 * numerics as a JSON number or a string, so both are normalised to a decimal
 * string first and then split into integer minor units.
 */
function requireMinorUnits(value: unknown): number {
  const text =
    typeof value === "number"
      ? String(value)
      : typeof value === "string"
        ? value.trim()
        : null;

  if (text === null) {
    return invalid();
  }

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);

  if (!match) {
    return invalid();
  }

  const whole = match[1].replace(/^0+(?=\d)/, "");
  const fraction = (match[2] ?? "").padEnd(2, "0");
  const minor = Number(`${whole}${fraction}`);

  if (!Number.isSafeInteger(minor) || minor > SERVICE_PRICE_MAX_MINOR) {
    return invalid();
  }

  return minor;
}

export function toService(row: ServiceRowLike): Service {
  return {
    id: requireString(row.id),
    nameAr: requireString(row.name_ar),
    nameEn: requireString(row.name_en),
    descriptionAr: optionalString(row.description_ar),
    descriptionEn: optionalString(row.description_en),
    defaultPriceMinor: requireMinorUnits(row.default_price),
    isActive: requireBoolean(row.is_active),
    createdAt: requireString(row.created_at),
    updatedAt: requireString(row.updated_at),
  };
}

export function toServiceListItem(row: ServiceRowLike): ServiceListItem {
  return {
    id: requireString(row.id),
    nameAr: requireString(row.name_ar),
    nameEn: requireString(row.name_en),
    descriptionAr: optionalString(row.description_ar),
    descriptionEn: optionalString(row.description_en),
    defaultPriceMinor: requireMinorUnits(row.default_price),
    isActive: requireBoolean(row.is_active),
    updatedAt: requireString(row.updated_at),
  };
}
