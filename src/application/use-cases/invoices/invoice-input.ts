import type {
  AddInvoiceItemInput,
  CreateDraftInvoiceInput,
  IssueInvoiceInput,
  SetInvoiceDiscountInput,
  UpdateDraftInvoiceInput,
  UpdateInvoiceItemInput,
  VoidInvoiceInput,
} from "@/domain/entities/invoice";
import type {
  RecordCashPaymentInput,
  ReversePaymentInput,
} from "@/domain/entities/payment";
import { parseMoneyInput, parseQuantityInput } from "@/domain/policies/money";

import { err, ok, type Result } from "../../result";
import type { InvoiceError } from "../../invoice-error";
import {
  addInvoiceItemSchema,
  createDraftInvoiceSchema,
  issueInvoiceSchema,
  mapInvoiceFieldErrors,
  recordCashPaymentSchema,
  removeInvoiceItemSchema,
  reversePaymentSchema,
  setInvoiceDiscountSchema,
  updateDraftInvoiceSchema,
  updateInvoiceItemSchema,
  voidInvoiceSchema,
  type AddInvoiceItemFormValues,
  type CreateDraftInvoiceFormValues,
  type InvoiceFieldErrors,
  type IssueInvoiceFormValues,
  type RecordCashPaymentFormValues,
  type RemoveInvoiceItemFormValues,
  type ReversePaymentFormValues,
  type SetInvoiceDiscountFormValues,
  type UpdateDraftInvoiceFormValues,
  type UpdateInvoiceItemFormValues,
  type VoidInvoiceFormValues,
} from "../../validation/invoice";

function validation(fieldErrors: InvoiceFieldErrors): InvoiceError {
  return { type: "validation", fieldErrors };
}

export function parseCreateDraftInvoiceInput(
  values: CreateDraftInvoiceFormValues,
): Result<CreateDraftInvoiceInput, InvoiceError> {
  const parsed = createDraftInvoiceSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({
    patientId: parsed.data.patientId,
    appointmentId: parsed.data.appointmentId,
    dueDate: parsed.data.dueDate,
    notes: parsed.data.notes,
  });
}

export function parseUpdateDraftInvoiceInput(
  invoiceId: string,
  values: UpdateDraftInvoiceFormValues,
): Result<UpdateDraftInvoiceInput, InvoiceError> {
  const parsed = updateDraftInvoiceSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({
    invoiceId,
    dueDate: parsed.data.dueDate,
    notes: parsed.data.notes,
  });
}

/**
 * Parses quantity and price once, in integer hundredths. An empty price means
 * "use the service default", which the RPC applies with `COALESCE`.
 */
export function parseAddInvoiceItemInput(
  invoiceId: string,
  values: AddInvoiceItemFormValues,
): Result<AddInvoiceItemInput, InvoiceError> {
  const parsed = addInvoiceItemSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  const quantity = parseQuantityInput(parsed.data.quantity);

  if (!quantity.ok) {
    return err(validation({ quantity: quantity.error }));
  }

  if (parsed.data.unitPrice === "") {
    return ok({
      invoiceId,
      serviceId: parsed.data.serviceId,
      quantityHundredths: quantity.minor,
      unitPriceMinor: null,
    });
  }

  const price = parseMoneyInput(parsed.data.unitPrice, { allowZero: true });

  if (!price.ok) {
    return err(validation({ unitPrice: price.error }));
  }

  return ok({
    invoiceId,
    serviceId: parsed.data.serviceId,
    quantityHundredths: quantity.minor,
    unitPriceMinor: price.minor,
  });
}

export function parseUpdateInvoiceItemInput(
  values: UpdateInvoiceItemFormValues,
): Result<
  { readonly invoiceId: string; readonly item: UpdateInvoiceItemInput },
  InvoiceError
> {
  const parsed = updateInvoiceItemSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  const quantity = parseQuantityInput(parsed.data.quantity);

  if (!quantity.ok) {
    return err(validation({ quantity: quantity.error }));
  }

  const price = parseMoneyInput(parsed.data.unitPrice, { allowZero: true });

  if (!price.ok) {
    return err(validation({ unitPrice: price.error }));
  }

  return ok({
    invoiceId: parsed.data.invoiceId,
    item: {
      itemId: parsed.data.itemId,
      quantityHundredths: quantity.minor,
      unitPriceMinor: price.minor,
    },
  });
}

export function parseRemoveInvoiceItemInput(
  values: RemoveInvoiceItemFormValues,
): Result<
  { readonly invoiceId: string; readonly itemId: string },
  InvoiceError
> {
  const parsed = removeInvoiceItemSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({ invoiceId: parsed.data.invoiceId, itemId: parsed.data.itemId });
}

export function parseSetInvoiceDiscountInput(
  values: SetInvoiceDiscountFormValues,
): Result<SetInvoiceDiscountInput, InvoiceError> {
  const parsed = setInvoiceDiscountSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  const amount = parseMoneyInput(parsed.data.discountAmount, {
    allowZero: true,
  });

  if (!amount.ok) {
    return err(validation({ discountAmount: amount.error }));
  }

  return ok({
    invoiceId: parsed.data.invoiceId,
    discountMinor: amount.minor,
  });
}

export function parseIssueInvoiceInput(
  values: IssueInvoiceFormValues,
): Result<IssueInvoiceInput, InvoiceError> {
  const parsed = issueInvoiceSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({ invoiceId: parsed.data.invoiceId, dueDate: parsed.data.dueDate });
}

export function parseVoidInvoiceInput(
  values: VoidInvoiceFormValues,
): Result<VoidInvoiceInput, InvoiceError> {
  const parsed = voidInvoiceSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({ invoiceId: parsed.data.invoiceId, reason: parsed.data.reason });
}

export function parseRecordCashPaymentInput(
  values: RecordCashPaymentFormValues,
): Result<RecordCashPaymentInput, InvoiceError> {
  const parsed = recordCashPaymentSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  // A payment of zero is not a payment; the database also rejects it.
  const amount = parseMoneyInput(parsed.data.amount, { allowZero: false });

  if (!amount.ok) {
    return err(validation({ amount: amount.error }));
  }

  return ok({
    invoiceId: parsed.data.invoiceId,
    amountMinor: amount.minor,
    notes: parsed.data.notes,
  });
}

export function parseReversePaymentInput(
  values: ReversePaymentFormValues,
): Result<ReversePaymentInput, InvoiceError> {
  const parsed = reversePaymentSchema.safeParse(values);

  if (!parsed.success) {
    return err(validation(mapInvoiceFieldErrors(parsed.error)));
  }

  return ok({ paymentId: parsed.data.paymentId, reason: parsed.data.reason });
}
