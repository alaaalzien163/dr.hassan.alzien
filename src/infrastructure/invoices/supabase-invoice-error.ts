import { InvoiceDataError } from "@/domain/errors/invoice-error";

interface SupabaseLikeError {
  code?: string;
  message?: string;
}

/**
 * Billing operation, used only to translate the same SQLSTATE into the most
 * accurate application code. Authorization always happens inside the RPC.
 */
export type BillingOperation =
  | "create"
  | "update"
  | "item"
  | "discount"
  | "issue"
  | "void"
  | "payment"
  | "reversal"
  | "read";

/**
 * Translates PostgREST and RPC failures into the billing vocabulary.
 *
 * Verified SQLSTATEs:
 * - `42501` inactive dentist / missing EXECUTE
 * - `P0002` invoice, item, payment or patient not found
 * - `22023` invalid quantity, price, discount, reason, due date, tax,
 *   currency or time zone
 * - `22007` due date earlier than the issue date
 * - `22003` discount over subtotal or payment over the remaining balance
 * - `55000` wrong invoice/payment status for the operation
 * - `23503` appointment does not belong to the patient
 *
 * Only the code is logged; rows, amounts and credentials never are.
 */
export function toInvoiceDataError(
  error: SupabaseLikeError | null,
  context: string,
  operation: BillingOperation = "read",
): InvoiceDataError {
  if (!error) {
    return new InvoiceDataError("unexpected");
  }

  console.error(
    `[${context}] database error`,
    error.code ?? "unknown",
    operation,
  );

  if (error.code === "42501") {
    return new InvoiceDataError("permission");
  }

  if (error.code === "PGRST116") {
    return new InvoiceDataError("not_found");
  }

  if (error.code === "P0002") {
    return new InvoiceDataError(
      operation === "create" ? "patient_not_found" : "not_found",
    );
  }

  if (error.code === "23503") {
    return new InvoiceDataError(
      operation === "create" ? "appointment_mismatch" : "not_found",
    );
  }

  if (error.code === "22007") {
    return new InvoiceDataError("invalid_due_date");
  }

  if (error.code === "22023") {
    const message = error.message ?? "";

    if (operation === "void" || operation === "reversal") {
      return new InvoiceDataError("reason_required");
    }

    if (operation === "issue") {
      if (/at least one item/i.test(message)) {
        return new InvoiceDataError("invoice_empty");
      }

      if (/clinic currency/i.test(message)) {
        return new InvoiceDataError("missing_currency");
      }

      if (/time zone/i.test(message)) {
        return new InvoiceDataError("missing_time_zone");
      }

      if (/tax rate/i.test(message)) {
        return new InvoiceDataError("invalid_tax_config");
      }

      return new InvoiceDataError("invalid_due_date");
    }

    if (operation === "item") {
      return new InvoiceDataError(
        /unit price/i.test(message) ? "invalid_amount" : "invalid_quantity",
      );
    }

    if (operation === "discount") {
      return new InvoiceDataError(
        /exceed the subtotal/i.test(message)
          ? "discount_exceeds_subtotal"
          : "invalid_amount",
      );
    }

    return new InvoiceDataError("invalid_amount");
  }

  if (error.code === "22003") {
    if (operation === "discount") {
      return new InvoiceDataError("discount_exceeds_subtotal");
    }

    if (operation === "payment") {
      return new InvoiceDataError("payment_exceeds_balance");
    }

    return new InvoiceDataError("amount_too_large");
  }

  if (error.code === "55000") {
    if (operation === "void") {
      return new InvoiceDataError("invalid_state");
    }

    if (operation === "reversal") {
      return new InvoiceDataError("already_reversed");
    }

    if (operation === "payment") {
      return new InvoiceDataError("not_issued");
    }

    if (operation === "issue") {
      return new InvoiceDataError("invalid_state");
    }

    return new InvoiceDataError("not_draft");
  }

  if (
    error.code === "23514" ||
    error.code === "22P02" ||
    error.code === "23502"
  ) {
    return new InvoiceDataError("invalid_amount");
  }

  const message = error.message ?? "";

  if (/fetch failed|network|econn|timeout/i.test(message)) {
    return new InvoiceDataError("network");
  }

  return new InvoiceDataError("unexpected");
}
