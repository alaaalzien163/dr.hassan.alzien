import type { InvoiceFieldErrors } from "@/application/validation/invoice";
import type { InvoiceDataErrorCode } from "@/domain/errors/invoice-error";

export type InvoiceErrorCode =
  | InvoiceDataErrorCode
  | "configuration"
  | "validation";

export type InvoiceActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: InvoiceErrorCode;
      fieldErrors?: InvoiceFieldErrors;
    }
  | { status: "saved"; invoiceNumber?: string };

export const initialInvoiceActionState: InvoiceActionState = {
  status: "idle",
};
