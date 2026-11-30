import "server-only";

import type {
  AddInvoiceItemFormValues,
  CreateDraftInvoiceFormValues,
  IssueInvoiceFormValues,
  RecordCashPaymentFormValues,
  RemoveInvoiceItemFormValues,
  ReversePaymentFormValues,
  SetInvoiceDiscountFormValues,
  UpdateDraftInvoiceFormValues,
  UpdateInvoiceItemFormValues,
  VoidInvoiceFormValues,
} from "@/application/validation/invoice";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { requireDentist } from "@/presentation/server/auth";

/** Every invoice action re-checks the session before touching the database. */
export async function resolveInvoiceActionLocale(
  formData: FormData,
): Promise<Locale> {
  return resolveInvoiceLocale(formData.get("locale"));
}

export async function resolveInvoiceLocale(value: unknown): Promise<Locale> {
  const locale = isLocale(value) ? value : defaultLocale;

  await requireDentist(locale);

  return locale;
}

export function readFormString(formData: FormData, key: string): string {
  const value = formData.get(key);

  return typeof value === "string" ? value : "";
}

export function readCreateDraftInvoiceFormValues(
  formData: FormData,
): CreateDraftInvoiceFormValues {
  return {
    patientId: readFormString(formData, "patientId"),
    appointmentId: readFormString(formData, "appointmentId"),
    dueDate: readFormString(formData, "dueDate"),
    notes: readFormString(formData, "notes"),
  };
}

export function readUpdateDraftInvoiceFormValues(
  formData: FormData,
): UpdateDraftInvoiceFormValues {
  return {
    dueDate: readFormString(formData, "dueDate"),
    notes: readFormString(formData, "notes"),
  };
}

export function readAddInvoiceItemFormValues(
  formData: FormData,
): AddInvoiceItemFormValues {
  return {
    serviceId: readFormString(formData, "serviceId"),
    quantity: readFormString(formData, "quantity"),
    unitPrice: readFormString(formData, "unitPrice"),
  };
}

export function readUpdateInvoiceItemFormValues(
  formData: FormData,
): UpdateInvoiceItemFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    itemId: readFormString(formData, "itemId"),
    quantity: readFormString(formData, "quantity"),
    unitPrice: readFormString(formData, "unitPrice"),
  };
}

export function readRemoveInvoiceItemFormValues(
  formData: FormData,
): RemoveInvoiceItemFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    itemId: readFormString(formData, "itemId"),
  };
}

export function readSetInvoiceDiscountFormValues(
  formData: FormData,
): SetInvoiceDiscountFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    discountAmount: readFormString(formData, "discountAmount"),
  };
}

export function readIssueInvoiceFormValues(
  formData: FormData,
): IssueInvoiceFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    dueDate: readFormString(formData, "dueDate"),
  };
}

export function readVoidInvoiceFormValues(
  formData: FormData,
): VoidInvoiceFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    reason: readFormString(formData, "reason"),
  };
}

export function readRecordCashPaymentFormValues(
  formData: FormData,
): RecordCashPaymentFormValues {
  return {
    invoiceId: readFormString(formData, "invoiceId"),
    amount: readFormString(formData, "amount"),
    notes: readFormString(formData, "notes"),
  };
}

export function readReversePaymentFormValues(
  formData: FormData,
): ReversePaymentFormValues {
  return {
    paymentId: readFormString(formData, "paymentId"),
    reason: readFormString(formData, "reason"),
  };
}
