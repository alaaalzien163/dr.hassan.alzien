import type { InvoiceDataErrorCode } from "@/domain/errors/invoice-error";
import { InvoiceDataError } from "@/domain/errors/invoice-error";

import type { InvoiceFieldErrors } from "./validation/invoice";

/**
 * Application-level billing failure.
 *
 * `validation` carries field errors; `data` wraps a translated database or
 * network code.
 */
export type InvoiceError =
  | { readonly type: "validation"; readonly fieldErrors: InvoiceFieldErrors }
  | { readonly type: "data"; readonly code: InvoiceDataErrorCode };

export function toInvoiceDataErrorCode(error: unknown): InvoiceDataErrorCode {
  return error instanceof InvoiceDataError ? error.code : "unexpected";
}

/** Page loaders only surface database codes. */
export function toInvoicePageErrorCode(
  error: InvoiceError,
): InvoiceDataErrorCode {
  return error.type === "data" ? error.code : "unexpected";
}
