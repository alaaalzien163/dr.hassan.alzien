import type {
  Invoice,
  InvoiceBalance,
  InvoicePaymentStatus,
  InvoiceStatus,
} from "../entities/invoice";
import { INVOICE_PAYMENT_STATUSES, INVOICE_STATUSES } from "../entities/invoice";
import type { PaymentStatus } from "../entities/payment";
import { PAYMENT_STATUSES } from "../entities/payment";

/** Input conventions, not database constraints. */
export const INVOICE_NOTES_MAX_LENGTH = 1000;
export const INVOICE_VOID_REASON_MAX_LENGTH = 500;
export const PAYMENT_NOTES_MAX_LENGTH = 500;
export const PAYMENT_REVERSAL_REASON_MAX_LENGTH = 500;
export const INVOICE_SEARCH_MAX_LENGTH = 80;
export const INVOICE_LIST_PAGE_SIZE = 20;
export const PAYMENT_LIST_PAGE_SIZE = 20;

/** Active services offered in the add-item picker (bounded read). */
export const INVOICE_SERVICE_OPTIONS_LIMIT = 500;

/** Appointment options for one patient; recent first. */
export const INVOICE_APPOINTMENT_OPTIONS_LIMIT = 30;

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return (
    typeof value === "string" &&
    (INVOICE_STATUSES as readonly string[]).includes(value)
  );
}

export function isInvoicePaymentStatus(
  value: unknown,
): value is InvoicePaymentStatus {
  return (
    typeof value === "string" &&
    (INVOICE_PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    (PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

/** Trims invoice notes and turns blank input into NULL (as the RPCs do). */
export function normalizeOptionalInvoiceText(value: string): string | null {
  const trimmed = value.trim();

  return trimmed === "" ? null : trimmed;
}

/**
 * Trims a void/reversal reason. The database requires a non-blank reason; the
 * application also caps it so an accidental paste cannot fill the audit log.
 */
export function normalizeReason(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

/** Strips characters that carry meaning inside a PostgREST `or` filter. */
export function sanitizeInvoiceSearch(value: string): string {
  return value
    .replace(/[%_,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, INVOICE_SEARCH_MAX_LENGTH);
}

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Validates a real calendar date without any timezone conversion. */
export function isValidDateOnly(value: string): boolean {
  const match = DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** ISO date-only strings compare correctly as plain strings. */
export function isDateOnlyOnOrAfter(value: string, minimum: string): boolean {
  return value >= minimum;
}

export function canEditInvoice(invoice: Invoice): boolean {
  return invoice.status === "draft";
}

export function canIssueInvoice(invoice: Invoice): boolean {
  return invoice.status === "draft";
}

/**
 * `void_invoice` refuses while any posted payment exists. Drafts may be
 * voided too: there is no delete path for invoices.
 */
export function canVoidInvoiceWithBalance(
  invoice: Invoice,
  balance: InvoiceBalance,
): boolean {
  return invoice.status !== "void" && balance.paidMinor === 0;
}

export function canRecordPayment(
  invoice: Invoice,
  balance: InvoiceBalance,
): boolean {
  return invoice.status === "issued" && balance.remainingMinor > 0;
}

export function canReversePayment(status: PaymentStatus): boolean {
  return status === "posted";
}

/** Number of posted payments, used only to explain a disabled void action. */
export function countPostedPayments(
  payments: readonly { readonly status: PaymentStatus }[],
): number {
  return payments.filter((payment) => payment.status === "posted").length;
}
