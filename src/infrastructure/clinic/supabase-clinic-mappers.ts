import type {
  ClinicLanguage,
  ClinicSettings,
  ClinicSettingsPatch,
} from "@/domain/entities/clinic-settings";
import {
  isClinicLanguage,
} from "@/domain/policies/clinic-settings";

import type { Database } from "@/types/database";

export type ClinicSettingsRow =
  Database["public"]["Tables"]["clinic_settings"]["Row"];
export type ClinicSettingsUpdate =
  Database["public"]["Tables"]["clinic_settings"]["Update"];

export function toClinicSettings(row: ClinicSettingsRow): ClinicSettings {
  return {
    id: true,
    clinicNameAr: row.clinic_name_ar,
    clinicNameEn: row.clinic_name_en,
    phone: row.phone,
    email: row.email,
    addressAr: row.address_ar,
    addressEn: row.address_en,
    countryCode: row.country_code,
    currencyCode: row.currency_code,
    timeZone: row.time_zone,
    supportedLanguages: row.supported_languages ?? [],
    defaultLanguage: isClinicLanguage(row.default_language)
      ? (row.default_language as ClinicLanguage)
      : null,
    logoPath: row.logo_path,
    taxEnabled: row.tax_enabled ?? false,
    taxRate:
      typeof row.tax_rate === "number" ? row.tax_rate : Number(row.tax_rate ?? 0),
    invoicePrefix: row.invoice_prefix,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toClinicSettingsUpdate(
  patch: ClinicSettingsPatch,
): ClinicSettingsUpdate {
  const update: ClinicSettingsUpdate = {};

  if (patch.clinicNameAr !== undefined) {
    update.clinic_name_ar = patch.clinicNameAr;
  }
  if (patch.clinicNameEn !== undefined) {
    update.clinic_name_en = patch.clinicNameEn;
  }
  if (patch.phone !== undefined) {
    update.phone = patch.phone;
  }
  if (patch.email !== undefined) {
    update.email = patch.email;
  }
  if (patch.addressAr !== undefined) {
    update.address_ar = patch.addressAr;
  }
  if (patch.addressEn !== undefined) {
    update.address_en = patch.addressEn;
  }
  if (patch.countryCode !== undefined) {
    update.country_code = patch.countryCode;
  }
  if (patch.currencyCode !== undefined) {
    update.currency_code = patch.currencyCode;
  }
  if (patch.timeZone !== undefined) {
    update.time_zone = patch.timeZone;
  }
  if (patch.defaultLanguage !== undefined) {
    update.default_language = patch.defaultLanguage;
  }
  if (patch.logoPath !== undefined) {
    update.logo_path = patch.logoPath;
  }
  if (patch.invoicePrefix !== undefined) {
    update.invoice_prefix = patch.invoicePrefix;
  }

  return update;
}
