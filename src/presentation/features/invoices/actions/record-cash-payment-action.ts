"use server";

import { revalidatePath } from "next/cache";

import { RecordCashPaymentUseCase } from "@/application/use-cases/invoices/record-cash-payment.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readRecordCashPaymentFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

export async function recordCashPaymentAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);
  const values = readRecordCashPaymentFormValues(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createInvoiceServices();
    const result = await new RecordCashPaymentUseCase(
      services.invoices,
      services.payments,
    ).execute(values);

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    await revalidateInvoicePatientPath(locale, values.invoiceId, services.invoices);
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices`);
  revalidatePath(`/${locale}/invoices/${values.invoiceId}`);
  revalidatePath(`/${locale}/invoices/${values.invoiceId}/edit`);
  revalidatePath(`/${locale}/payments`);
  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/dashboard`);

  return { status: "saved" };
}
