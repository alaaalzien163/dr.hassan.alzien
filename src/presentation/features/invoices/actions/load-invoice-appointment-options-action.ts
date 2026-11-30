"use server";

import type { InvoiceAppointmentOption } from "@/domain/entities/invoice";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { loadInvoiceAppointmentOptions } from "@/presentation/server/invoices";

import { resolveInvoiceLocale } from "./action-context";

export type InvoiceAppointmentOptionsState =
  | { status: "idle" }
  | { status: "error" }
  | { status: "ok"; options: InvoiceAppointmentOption[] };

export async function loadInvoiceAppointmentOptionsAction(input: {
  locale: string;
  patientId: string;
}): Promise<InvoiceAppointmentOptionsState> {
  await resolveInvoiceLocale(input.locale);

  if (!readSupabaseEnv()) {
    return { status: "error" };
  }

  try {
    const result = await loadInvoiceAppointmentOptions(input.patientId);

    return result.ok
      ? { status: "ok", options: [...result.value] }
      : { status: "error" };
  } catch {
    return { status: "error" };
  }
}
