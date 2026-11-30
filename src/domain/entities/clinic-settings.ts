export type ClinicLanguage = "ar" | "en";

/**
 * The single clinic settings record (`id = true`).
 *
 * Every column that the database does not guarantee as non-null is modelled as
 * nullable, so the presentation layer always has to decide how to display an
 * unconfigured value instead of assuming one.
 */
export interface ClinicSettings {
  readonly id: true;
  readonly clinicNameAr: string | null;
  readonly clinicNameEn: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly addressAr: string | null;
  readonly addressEn: string | null;
  readonly countryCode: string | null;
  readonly currencyCode: string | null;
  readonly timeZone: string | null;
  readonly supportedLanguages: readonly string[];
  readonly defaultLanguage: ClinicLanguage | null;
  readonly logoPath: string | null;
  readonly taxEnabled: boolean;
  readonly taxRate: number;
  readonly invoicePrefix: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * Fields the application is allowed to write in this phase. Tax columns are
 * intentionally absent: taxes stay disabled and are not editable here.
 */
export interface ClinicSettingsPatch {
  clinicNameAr?: string | null;
  clinicNameEn?: string | null;
  phone?: string | null;
  email?: string | null;
  addressAr?: string | null;
  addressEn?: string | null;
  countryCode?: string | null;
  currencyCode?: string | null;
  timeZone?: string | null;
  defaultLanguage?: ClinicLanguage | null;
  logoPath?: string | null;
  invoicePrefix?: string | null;
}
