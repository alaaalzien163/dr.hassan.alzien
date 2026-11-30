"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { IssueInvoiceUseCase } from "@/application/use-cases/invoices/issue-invoice.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createInvoiceServices } from "@/presentation/server/invoices";

import {
  readIssueInvoiceFormValues,
  resolveInvoiceActionLocale,
} from "./action-context";
import { toInvoiceErrorState } from "./error-mapping";
import type { InvoiceActionState } from "./invoice-action-types";
import { revalidateInvoicePatientPath } from "./revalidation";

/**
 * Issues the invoice after the explicit review confirmation. The number is
 * created inside the database; the browser only receives the final page.
 */
export async function issueInvoiceAction(
  _previousState: InvoiceActionState,
  formData: FormData,
): Promise<InvoiceActionState> {
  const locale = await resolveInvoiceActionLocale(formData);
  const values = readIssueInvoiceFormValues(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createInvoiceServices();
    const result = await new IssueInvoiceUseCase(services.invoices).execute(
      values,
    );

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
  revalidatePath(`/${locale}/patients`);
  revalidatePath(`/${locale}/dashboard`);

  redirect(`/${locale}/invoices/${values.invoiceId}`);
}
