import type { InvoiceError } from "@/application/invoice-error";

import type { InvoiceActionState } from "./invoice-action-types";

/** Maps an application failure to a state the form can render. */
export function toInvoiceErrorState(error: InvoiceError): InvoiceActionState {
  if (error.type === "validation") {
    return {
      status: "error",
      errorCode: "validation",
      fieldErrors: error.fieldErrors,
    };
  }

  return { status: "error", errorCode: error.code };
}
