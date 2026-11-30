import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";
import {
  generalSettingsSchema,
  invoiceSettingsSchema,
  mapGeneralFieldErrors,
  mapInvoiceFieldErrors,
  mapRegionalFieldErrors,
  regionalSettingsSchema,
  type ClinicSettingsField,
  type GeneralSettingsInput,
  type InvoiceSettingsInput,
  type RegionalSettingsInput,
  type SettingsFieldError,
} from "../../validation/clinic-settings";

export type ClinicSettingsUpdateInput =
  | { section: "general"; values: GeneralSettingsInput }
  | { section: "regional"; values: RegionalSettingsInput }
  | { section: "invoice"; values: InvoiceSettingsInput };

export type UpdateClinicSettingsFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<ClinicSettingsField, SettingsFieldError>>;
    }
  | { type: "repository"; code: ClinicDataErrorCode };

function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}

export class UpdateClinicSettingsUseCase {
  constructor(private readonly repository: ClinicSettingsRepository) {}

  async execute(
    input: ClinicSettingsUpdateInput,
  ): Promise<Result<ClinicSettings, UpdateClinicSettingsFailure>> {
    if (input.section === "general") {
      const parsed = generalSettingsSchema.safeParse(input.values);

      if (!parsed.success) {
        return err({
          type: "validation",
          fieldErrors: mapGeneralFieldErrors(parsed.error),
        });
      }

      return this.persist({
        clinicNameAr: parsed.data.clinicNameAr,
        clinicNameEn: parsed.data.clinicNameEn,
        phone: emptyToNull(parsed.data.phone),
        email: emptyToNull(parsed.data.email),
        addressAr: emptyToNull(parsed.data.addressAr),
        addressEn: emptyToNull(parsed.data.addressEn),
      });
    }

    if (input.section === "regional") {
      const parsed = regionalSettingsSchema.safeParse(input.values);

      if (!parsed.success) {
        return err({
          type: "validation",
          fieldErrors: mapRegionalFieldErrors(parsed.error),
        });
      }

      return this.persist({
        countryCode: emptyToNull(parsed.data.countryCode),
        currencyCode: emptyToNull(parsed.data.currencyCode),
        timeZone: emptyToNull(parsed.data.timeZone),
      });
    }

    const parsed = invoiceSettingsSchema.safeParse(input.values);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapInvoiceFieldErrors(parsed.error),
      });
    }

    return this.persist({
      invoicePrefix: emptyToNull(parsed.data.invoicePrefix),
    });
  }

  private async persist(
    patch: Parameters<ClinicSettingsRepository["update"]>[0],
  ): Promise<Result<ClinicSettings, UpdateClinicSettingsFailure>> {
    try {
      return ok(await this.repository.update(patch));
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }
  }
}
