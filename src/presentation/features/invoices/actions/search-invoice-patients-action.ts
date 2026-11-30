"use server";

import { SearchSelectablePatientsUseCase } from "@/application/use-cases/appointments/search-selectable-patients.use-case";
import type { SelectablePatient } from "@/domain/entities/appointment";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createPatientServices } from "@/presentation/server/patients";

import { resolveInvoiceLocale } from "./action-context";

export type InvoicePatientSearchState =
  | { status: "idle" }
  | { status: "error" }
  | { status: "ok"; patients: SelectablePatient[] };

export async function searchInvoicePatientsAction(input: {
  locale: string;
  term: string;
}): Promise<InvoicePatientSearchState> {
  await resolveInvoiceLocale(input.locale);

  if (!readSupabaseEnv()) {
    return { status: "error" };
  }

  try {
    const services = await createPatientServices();
    const result = await new SearchSelectablePatientsUseCase(
      services.patients,
    ).execute(input.term);

    if (!result.ok) {
      return { status: "error" };
    }

    return { status: "ok", patients: result.value };
  } catch {
    return { status: "error" };
  }
}
