"use server";

import { revalidatePath } from "next/cache";

import { AddInvoiceItemUseCase } from "@/application/use-cases/invoices/add-invoice-item.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readAddInvoiceItemFormValues,
  readFormString,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

export async function addInvoiceItemAction(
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
    const result = await new AddInvoiceItemUseCase(services.invoices).execute(
      invoiceId,
      readAddInvoiceItemFormValues(formData),
    );

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    await revalidateInvoicePatientPath(locale, invoiceId, services.invoices);
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices/${invoiceId}/edit`);
  revalidatePath(`/${locale}/invoices/${invoiceId}`);
  revalidatePath(`/${locale}/dashboard`);

  return { status: "saved" };
}
