import { z } from "zod";

import type { ServiceStatusFilter } from "@/domain/entities/service";
import {
  normalizeServiceDescription,
  normalizeServiceText,
  parseServicePrice,
  sanitizeServiceSearch,
  SERVICE_DESCRIPTION_MAX_LENGTH,
  SERVICE_NAME_MAX_LENGTH,
} from "@/domain/policies/service";

export const SERVICE_PAGE_SIZE = 10;
export const SERVICE_MAX_PAGE = 10_000;

export type ServiceField =
  | "nameAr"
  | "nameEn"
  | "descriptionAr"
  | "descriptionEn"
  | "defaultPrice"
  | "isActive";

export type ServiceFieldError =
  | "required"
  | "too_long"
  | "invalid_price"
  | "price_too_large"
  | "invalid_status";

export type ServiceFieldErrors = Partial<
  Record<ServiceField, ServiceFieldError>
>;

const requiredName = z
  .string()
  .trim()
  .min(1, "required")
  .max(SERVICE_NAME_MAX_LENGTH, "too_long")
  .transform(normalizeServiceText);

const optionalDescription = z
  .string()
  .trim()
  .max(SERVICE_DESCRIPTION_MAX_LENGTH, "too_long")
  .transform(normalizeServiceDescription);

/**
 * Keeps the raw string in the parsed output and validates it here, so the use
 * case can convert to minor units once with integer arithmetic.
 */
const priceField = z.string().superRefine((value, ctx) => {
  const parsed = parseServicePrice(value);

  if (!parsed.ok) {
    ctx.addIssue({ code: "custom", message: parsed.error });
  }
});

const statusField = z
  .string()
  .refine(
    (value) => value === "true" || value === "false",
    "invalid_status",
  )
  .transform((value) => value === "true");

export const serviceFormSchema = z.object({
  nameAr: requiredName,
  nameEn: requiredName,
  descriptionAr: optionalDescription,
  descriptionEn: optionalDescription,
  defaultPrice: priceField,
  isActive: statusField,
});

export type ServiceFormValues = z.input<typeof serviceFormSchema>;
export type ServiceFormData = z.output<typeof serviceFormSchema>;

export const serviceIdSchema = z.uuid();

/** Concurrency token loaded with the edit form; never used as authorization. */
export const serviceUpdatedAtSchema = z.string().trim().min(1);

export const setServiceActiveSchema = z.object({
  serviceId: z.uuid(),
  isActive: z.boolean(),
});

const SERVICE_FIELDS: readonly ServiceField[] = [
  "nameAr",
  "nameEn",
  "descriptionAr",
  "descriptionEn",
  "defaultPrice",
  "isActive",
];

export function mapServiceFieldErrors(
  error: z.ZodError,
): ServiceFieldErrors {
  const fieldErrors: ServiceFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field !== "string" ||
      !(SERVICE_FIELDS as readonly string[]).includes(field)
    ) {
      continue;
    }

    const typedField = field as ServiceField;
    fieldErrors[typedField] ??= issue.message as ServiceFieldError;
  }

  return fieldErrors;
}

export interface ServiceListParams {
  readonly search: string | null;
  readonly status: ServiceStatusFilter;
  readonly page: number;
  readonly pageSize: number;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
}

export function parseServiceListParams(
  input: Record<string, unknown>,
): ServiceListParams {
  const rawStatus = firstString(input.status);
  const status: ServiceStatusFilter =
    rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";

  const rawPage = Number.parseInt(firstString(input.page) ?? "1", 10);
  const page = Number.isFinite(rawPage)
    ? Math.min(Math.max(rawPage, 1), SERVICE_MAX_PAGE)
    : 1;

  const rawSearch = firstString(input.q) ?? "";
  const search = sanitizeServiceSearch(rawSearch);

  return {
    search: search.length > 0 ? search : null,
    status,
    page,
    pageSize: SERVICE_PAGE_SIZE,
  };
}
