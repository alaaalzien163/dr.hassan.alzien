import "server-only";

import { revalidatePath } from "next/cache";

import { invoiceIdSchema } from "@/application/validation/invoice";
import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";
import type { Locale } from "@/i18n/config";

/** Revalidates one patient's invoice history after a billing write. */
export function revalidatePatientInvoicesPath(
  locale: Locale,
  patientId: string,
): void {
  if (!invoiceIdSchema.safeParse(patientId).success) {
    return;
  }

  revalidatePath(`/${locale}/patients/${patientId}`);
}

/**
 * Looks up the invoice only to revalidate its patient's history page. A cache
 * invalidation failure must never turn a completed billing write into an error.
 */
export async function revalidateInvoicePatientPath(
  locale: Locale,
  invoiceId: string,
  invoices: InvoiceRepository,
): Promise<void> {
  if (!invoiceIdSchema.safeParse(invoiceId).success) {
    return;
  }

  try {
    const invoice = await invoices.findById(invoiceId);

    if (invoice) {
      revalidatePatientInvoicesPath(locale, invoice.patientId);
    }
  } catch (error) {
    console.error(
      "[invoices/revalidate-patient] cache invalidation lookup failed",
      error instanceof Error ? error.name : "unknown",
    );
  }
}
