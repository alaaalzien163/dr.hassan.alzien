import { z } from "zod";

import type {
  InvoicePaymentStatusFilter,
  InvoiceStatusFilter,
} from "@/domain/entities/invoice";
import {
  INVOICE_LIST_PAGE_SIZE,
  INVOICE_NOTES_MAX_LENGTH,
  INVOICE_VOID_REASON_MAX_LENGTH,
  isValidDateOnly,
  normalizeOptionalInvoiceText,
  normalizeReason,
  PAYMENT_LIST_PAGE_SIZE,
  PAYMENT_NOTES_MAX_LENGTH,
  PAYMENT_REVERSAL_REASON_MAX_LENGTH,
  sanitizeInvoiceSearch,
} from "@/domain/policies/invoice";
import type { PaymentStatusFilter } from "@/domain/entities/payment";

export const INVOICE_MAX_PAGE = 10_000;

export type InvoiceField =
  | "patientId"
  | "appointmentId"
  | "dueDate"
  | "notes"
  | "serviceId"
  | "quantity"
  | "unitPrice"
  | "discountAmount"
  | "reason"
  | "amount";

export type InvoiceFieldError =
  | "required"
  | "invalid_id"
  | "invalid_date"
  | "too_long"
  | "invalid_quantity"
  | "quantity_too_large"
  | "invalid_amount"
  | "amount_too_large"
  | "discount_too_large"
  | "payment_too_large"
  | "invalid_reason";

export type InvoiceFieldErrors = Partial<
  Record<InvoiceField, InvoiceFieldError>
>;

export const invoiceIdSchema = z.uuid();
export const invoiceItemIdSchema = z.uuid();
export const paymentIdSchema = z.uuid();

const requiredId = z
  .string()
  .trim()
  .min(1, "required")
  .refine((value) => z.uuid().safeParse(value).success, "invalid_id");

const optionalId = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value !== "" && !z.uuid().safeParse(value).success) {
      ctx.addIssue({ code: "custom", message: "invalid_id" });
    }
  })
  .transform((value) => (value === "" ? null : value));

const optionalDate = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value !== "" && !isValidDateOnly(value)) {
      ctx.addIssue({ code: "custom", message: "invalid_date" });
    }
  })
  .transform((value) => (value === "" ? null : value));

const notesField = z
  .string()
  .max(INVOICE_NOTES_MAX_LENGTH, "too_long")
  .transform(normalizeOptionalInvoiceText);

const reasonField = z
  .string()
  .max(INVOICE_VOID_REASON_MAX_LENGTH, "too_long")
  .transform(normalizeReason)
  .refine((value) => value.length > 0, "required");

const paymentNotesField = z
  .string()
  .max(PAYMENT_NOTES_MAX_LENGTH, "too_long")
  .transform(normalizeOptionalInvoiceText);

const reversalReasonField = z
  .string()
  .max(PAYMENT_REVERSAL_REASON_MAX_LENGTH, "too_long")
  .transform(normalizeReason)
  .refine((value) => value.length > 0, "required");

export const createDraftInvoiceSchema = z.object({
  patientId: requiredId,
  appointmentId: optionalId,
  dueDate: optionalDate,
  notes: notesField,
});

export const updateDraftInvoiceSchema = z.object({
  dueDate: optionalDate,
  notes: notesField,
});

export const addInvoiceItemSchema = z.object({
  serviceId: requiredId,
  quantity: z.string().trim().default("1"),
  unitPrice: z.string().trim().default(""),
});

export const updateInvoiceItemSchema = z.object({
  invoiceId: invoiceIdSchema,
  itemId: invoiceItemIdSchema,
  quantity: z.string().trim().min(1, "required"),
  unitPrice: z.string().trim().min(1, "required"),
});

export const removeInvoiceItemSchema = z.object({
  invoiceId: invoiceIdSchema,
  itemId: invoiceItemIdSchema,
});

export const setInvoiceDiscountSchema = z.object({
  invoiceId: invoiceIdSchema,
  discountAmount: z.string().trim().min(1, "required"),
});

export const issueInvoiceSchema = z.object({
  invoiceId: invoiceIdSchema,
  dueDate: optionalDate,
});

export const voidInvoiceSchema = z.object({
  invoiceId: invoiceIdSchema,
  reason: reasonField,
});

export const recordCashPaymentSchema = z.object({
  invoiceId: invoiceIdSchema,
  amount: z.string().trim().min(1, "required"),
  notes: paymentNotesField,
});

export const reversePaymentSchema = z.object({
  paymentId: paymentIdSchema,
  reason: reversalReasonField,
});

export interface CreateDraftInvoiceFormValues {
  readonly patientId: string;
  readonly appointmentId: string;
  readonly dueDate: string;
  readonly notes: string;
}

export interface UpdateDraftInvoiceFormValues {
  readonly dueDate: string;
  readonly notes: string;
}

export interface AddInvoiceItemFormValues {
  readonly serviceId: string;
  readonly quantity: string;
  readonly unitPrice: string;
}

export interface UpdateInvoiceItemFormValues {
  readonly invoiceId: string;
  readonly itemId: string;
  readonly quantity: string;
  readonly unitPrice: string;
}

export interface RemoveInvoiceItemFormValues {
  readonly invoiceId: string;
  readonly itemId: string;
}

export interface SetInvoiceDiscountFormValues {
  readonly invoiceId: string;
  readonly discountAmount: string;
}

export interface IssueInvoiceFormValues {
  readonly invoiceId: string;
  readonly dueDate: string;
}

export interface VoidInvoiceFormValues {
  readonly invoiceId: string;
  readonly reason: string;
}

export interface RecordCashPaymentFormValues {
  readonly invoiceId: string;
  readonly amount: string;
  readonly notes: string;
}

export interface ReversePaymentFormValues {
  readonly paymentId: string;
  readonly reason: string;
}

const INVOICE_FIELDS: readonly InvoiceField[] = [
  "patientId",
  "appointmentId",
  "dueDate",
  "notes",
  "serviceId",
  "quantity",
  "unitPrice",
  "discountAmount",
  "reason",
  "amount",
];

/** Maps Zod issues onto the first error per known form field. */
export function mapInvoiceFieldErrors(error: z.ZodError): InvoiceFieldErrors {
  const fieldErrors: InvoiceFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field !== "string" ||
      !(INVOICE_FIELDS as readonly string[]).includes(field)
    ) {
      continue;
    }

    const typedField = field as InvoiceField;
    fieldErrors[typedField] ??= issue.message as InvoiceFieldError;
  }

  return fieldErrors;
}

export interface InvoiceListParams {
  readonly status: InvoiceStatusFilter;
  readonly paymentStatus: InvoicePaymentStatusFilter;
  readonly search: string | null;
  readonly page: number;
  readonly pageSize: number;
}

export interface PaymentListParams {
  readonly status: PaymentStatusFilter;
  readonly search: string | null;
  readonly page: number;
  readonly pageSize: number;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
}

function parsePage(value: unknown): number {
  const raw = Number.parseInt(firstString(value) ?? "1", 10);

  return Number.isFinite(raw) ? Math.min(Math.max(raw, 1), INVOICE_MAX_PAGE) : 1;
}

function parseSearch(value: unknown): string | null {
  const term = sanitizeInvoiceSearch(firstString(value) ?? "");

  return term.length > 0 ? term : null;
}

export function parseInvoiceListParams(
  input: Record<string, unknown>,
): InvoiceListParams {
  const rawStatus = firstString(input.status);
  const status: InvoiceStatusFilter =
    rawStatus === "draft" || rawStatus === "issued" || rawStatus === "void"
      ? rawStatus
      : "all";

  const rawPayment = firstString(input.payment);
  const paymentStatus: InvoicePaymentStatusFilter =
    rawPayment === "draft" ||
    rawPayment === "void" ||
    rawPayment === "paid" ||
    rawPayment === "overdue" ||
    rawPayment === "partially_paid" ||
    rawPayment === "unpaid"
      ? rawPayment
      : "all";

  return {
    status,
    paymentStatus,
    search: parseSearch(input.q),
    page: parsePage(input.page),
    pageSize: INVOICE_LIST_PAGE_SIZE,
  };
}

export function parsePaymentListParams(
  input: Record<string, unknown>,
): PaymentListParams {
  const rawStatus = firstString(input.status);
  const status: PaymentStatusFilter =
    rawStatus === "posted" || rawStatus === "reversed" ? rawStatus : "all";

  return {
    status,
    search: parseSearch(input.q),
    page: parsePage(input.page),
    pageSize: PAYMENT_LIST_PAGE_SIZE,
  };
}

/** Shared page size for the invoice list UI. */
export const INVOICE_PAGE_SIZE = INVOICE_LIST_PAGE_SIZE;
