"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { CreateDraftInvoiceUseCase } from "@/application/use-cases/invoices/create-draft-invoice.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readCreateDraftInvoiceFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidatePatientInvoicesPath } from "./revalidation";

export async function createDraftInvoiceAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);
  const values = readCreateDraftInvoiceFormValues(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  let invoiceId: string;

  try {
    const services = await createInvoiceServices();
    const result = await new CreateDraftInvoiceUseCase(
      services.invoices,
    ).execute(values);

    if (!result.ok) {
      return toInvoiceErrorState(result.error);
    }

    invoiceId = result.value;
    revalidatePatientInvoicesPath(locale, values.patientId);
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/invoices`);
  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/dashboard`);

  redirect(`/${locale}/invoices/${invoiceId}/edit`);
}
