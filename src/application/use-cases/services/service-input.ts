import type { ServiceInput } from "@/domain/entities/service";
import { parseServicePrice } from "@/domain/policies/service";

import { err, ok, type Result } from "../../result";
import type { ServiceError } from "../../service-error";
import {
  mapServiceFieldErrors,
  serviceFormSchema,
  type ServiceFormData,
  type ServiceFormValues,
} from "../../validation/service";

function emptyToNull(value: string): string | null {
  return value.length > 0 ? value : null;
}

function toServiceInput(
  data: ServiceFormData,
  defaultPriceMinor: number,
): ServiceInput {
  return {
    nameAr: data.nameAr,
    nameEn: data.nameEn,
    descriptionAr: emptyToNull(data.descriptionAr),
    descriptionEn: emptyToNull(data.descriptionEn),
    defaultPriceMinor,
    isActive: data.isActive,
  };
}

/**
 * Shared create/update pipeline: validate the form, then convert the price
 * string to integer minor units exactly once.
 */
export function parseServiceForm(
  values: ServiceFormValues,
): Result<ServiceInput, ServiceError> {
  const parsed = serviceFormSchema.safeParse(values);

  if (!parsed.success) {
    return err({
      type: "validation",
      fieldErrors: mapServiceFieldErrors(parsed.error),
    });
  }

  const price = parseServicePrice(parsed.data.defaultPrice);

  if (!price.ok) {
    return err({
      type: "validation",
      fieldErrors: { defaultPrice: price.error },
    });
  }

  return ok(toServiceInput(parsed.data, price.minor));
}
