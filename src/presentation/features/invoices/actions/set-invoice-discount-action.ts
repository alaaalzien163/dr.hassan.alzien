"use server";

import { revalidatePath } from "next/cache";

import { SetInvoiceDiscountUseCase } from "@/application/use-cases/invoices/set-invoice-discount.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readSetInvoiceDiscountFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

export async function setInvoiceDiscountAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);
  const values = readSetInvoiceDiscountFormValues(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createInvoiceServices();
    const result = await new SetInvoiceDiscountUseCase(
      services.invoices,
    ).execute(values);

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    await revalidateInvoicePatientPath(locale, values.invoiceId, services.invoices);
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices/${values.invoiceId}/edit`);
  revalidatePath(`/${locale}/invoices/${values.invoiceId}`);
  revalidatePath(`/${locale}/dashboard`);

  return { status: "saved" };
}
