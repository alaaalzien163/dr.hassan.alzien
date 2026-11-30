"use server";

import { revalidatePath } from "next/cache";

import { UpdateDraftInvoiceUseCase } from "@/application/use-cases/invoices/update-draft-invoice.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readFormString,
  readUpdateDraftInvoiceFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

export async function updateDraftInvoiceAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  const invoiceId = readFormString(formData, "invoiceId");

  try {
    const services = await createInvoiceServices();
    const result = await new UpdateDraftInvoiceUseCase(
      services.invoices,
    ).execute(invoiceId, readUpdateDraftInvoiceFormValues(formData));

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    await revalidateInvoicePatientPath(locale, invoiceId, services.invoices);
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices`);
  revalidatePath(`/${locale}/invoices/${invoiceId}`);
  revalidatePath(`/${locale}/invoices/${invoiceId}/edit`);
  revalidatePath(`/${locale}/dashboard`);

  return { status: "saved" };
}
