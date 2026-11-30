/**
 * Domain-level invoice/payment failures. The presentation layer translates
 * these codes; raw database messages never reach the browser.
 *
 * Codes are operation-specific where the inspected SQL distinguishes them, and
 * `invalid_state` covers `55000` when a pre-check could not separate the cases.
 */
export type InvoiceDataErrorCode =
  | "not_found"
  | "patient_not_found"
  | "patient_archived"
  | "appointment_mismatch"
  | "service_not_found"
  | "not_draft"
  | "not_issued"
  | "not_editable"
  | "invalid_state"
  | "invalid_quantity"
  | "invalid_amount"
  | "amount_too_large"
  | "invoice_empty"
  | "discount_exceeds_subtotal"
  | "payment_exceeds_balance"
  | "invalid_due_date"
  | "missing_currency"
  | "missing_time_zone"
  | "invalid_tax_config"
  | "already_void"
  | "already_reversed"
  | "has_posted_payments"
  | "reason_required"
  | "conflict"
  | "permission"
  | "network"
  | "unexpected";

export class InvoiceDataError extends Error {
  constructor(
    readonly code: InvoiceDataErrorCode,
    options?: { cause?: unknown },
  ) {
    super(code, options);
    this.name = "InvoiceDataError";
  }
}
