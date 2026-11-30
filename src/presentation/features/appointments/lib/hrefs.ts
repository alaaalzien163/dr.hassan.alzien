import type {
  AppointmentStatus,
  AppointmentView,
} from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";

export interface AppointmentsHrefInput {
  readonly view?: AppointmentView;
  readonly date?: string;
  readonly status?: AppointmentStatus | null;
  readonly search?: string | null;
  readonly page?: number;
  readonly from?: string | null;
  readonly to?: string | null;
}

export function buildAppointmentsHref(
  locale: Locale,
  input: AppointmentsHrefInput,
): string {
  const params = new URLSearchParams();

  if (input.view === "week" || input.view === "list") {
    params.set("view", input.view);
  }

  if (input.view !== "list" && input.date) {
    params.set("date", input.date);
  }

  if (input.view === "list") {
    if (input.from) params.set("from", input.from);
    if (input.to) params.set("to", input.to);
  }

  if (input.status) {
    params.set("status", input.status);
  }

  if (input.search) {
    params.set("q", input.search);
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  const query = params.toString();

  return `/${locale}/appointments${query ? `?${query}` : ""}`;
}

export function buildNewAppointmentHref(
  locale: Locale,
  input: { date?: string; start?: string; end?: string } = {},
): string {
  const params = new URLSearchParams();

  if (input.date) params.set("date", input.date);
  if (input.start) params.set("start", input.start);
  if (input.end) params.set("end", input.end);

  const query = params.toString();

  return `/${locale}/appointments/new${query ? `?${query}` : ""}`;
}

export function buildAppointmentDetailsHref(
  locale: Locale,
  appointmentId: string,
): string {
  return `/${locale}/appointments/${appointmentId}`;
}

export function buildAppointmentEditHref(
  locale: Locale,
  appointmentId: string,
): string {
  return `/${locale}/appointments/${appointmentId}/edit`;
}

export function buildPatientProfileHref(
  locale: Locale,
  patientId: string,
): string {
  return `/${locale}/patients/${patientId}`;
}
