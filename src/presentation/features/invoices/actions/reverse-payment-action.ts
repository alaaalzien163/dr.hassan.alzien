"use server";

import { revalidatePath } from "next/cache";

import { ReversePaymentUseCase } from "@/application/use-cases/payments/reverse-payment.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";
import { invoiceIdSchema } from "@/application/validation/invoice";

import {
  readFormString,
  readReversePaymentFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

export async function reversePaymentAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);
  const values = readReversePaymentFormValues(formData);
  const invoiceId = readFormString(formData, "invoiceId");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createInvoiceServices();
    const result = await new ReversePaymentUseCase(
      services.payments,
    ).execute(values);

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    if (invoiceIdSchema.safeParse(invoiceId).success) {
      await revalidateInvoicePatientPath(locale, invoiceId, services.invoices);
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices`);
  revalidatePath(`/${locale}/payments`);
  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/dashboard`);

  if (invoiceIdSchema.safeParse(invoiceId).success) {
    revalidatePath(`/${locale}/invoices/${invoiceId}`);
    revalidatePath(`/${locale}/invoices/${invoiceId}/edit`);
  }

  return { status: "saved" };
}
