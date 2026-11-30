import type { AppointmentStatus } from "../entities/dashboard-appointment";
import type {
  InvoicePaymentStatus,
  InvoiceStatus,
} from "../entities/dashboard-invoice";

/**
 * Only these two statuses count as upcoming. Completed, cancelled, and no-show
 * appointments are deliberately excluded.
 */
export const UPCOMING_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  "scheduled",
  "confirmed",
];

/** Cancelled appointments are excluded from the dashboard day list. */
export const EXCLUDED_DAY_APPOINTMENT_STATUS: AppointmentStatus = "cancelled";

const APPOINTMENT_STATUSES: readonly string[] = [
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
];

const INVOICE_STATUSES: readonly string[] = ["draft", "issued", "void"];

const PAYMENT_STATUSES: readonly string[] = [
  "draft",
  "void",
  "paid",
  "overdue",
  "partially_paid",
  "unpaid",
];

let supportedCurrencies: Set<string> | null = null;

export function isAppointmentStatus(
  value: unknown,
): value is AppointmentStatus {
  return typeof value === "string" && APPOINTMENT_STATUSES.includes(value);
}

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === "string" && INVOICE_STATUSES.includes(value);
}

export function isInvoicePaymentStatus(
  value: unknown,
): value is InvoicePaymentStatus {
  return typeof value === "string" && PAYMENT_STATUSES.includes(value);
}

/**
 * Uses the runtime's ISO currency database, mirroring the timezone policy.
 * Unknown three-letter codes (for example "ZZZ") are rejected instead of being
 * printed as if they were a real currency.
 */
export function isSupportedCurrency(value: string): boolean {
  if (!value.trim()) {
    return false;
  }

  supportedCurrencies ??= new Set(Intl.supportedValuesOf("currency"));

  return supportedCurrencies.has(value.trim().toUpperCase());
}
