import type { DashboardAppointment } from "@/domain/entities/dashboard-appointment";
import type { DashboardInvoice } from "@/domain/entities/dashboard-invoice";
import type { DashboardPatient } from "@/domain/entities/dashboard-patient";
import type { DashboardSummary } from "@/domain/entities/dashboard-summary";
import { DashboardDataError } from "@/domain/errors/dashboard-data-error";
import { isValidTimeZone } from "@/domain/policies/clinic-settings";
import {
  isAppointmentStatus,
  isInvoicePaymentStatus,
  isInvoiceStatus,
} from "@/domain/policies/dashboard";

import type { Database, Json } from "@/types/database";

export type AppointmentRow = Pick<
  Database["public"]["Tables"]["appointments"]["Row"],
  "id" | "patient_id" | "start_at" | "end_at" | "status" | "reason"
>;

export type InvoiceRow = Pick<
  Database["public"]["Views"]["invoice_balances"]["Row"],
  | "id"
  | "invoice_number"
  | "patient_id"
  | "issue_date"
  | "total_amount"
  | "remaining_balance"
  | "currency_code"
  | "invoice_status"
  | "payment_status"
>;

export type PatientRow = Pick<
  Database["public"]["Tables"]["patients"]["Row"],
  "id" | "full_name" | "phone"
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readFiniteNumber(value: unknown, context: string): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  throw new DashboardDataError("invalid_response", {
    cause: `invalid_number:${context}`,
  });
}

function readString(value: unknown, context: string): string {
  if (typeof value === "string" && value.trim() !== "") {
    return value;
  }

  throw new DashboardDataError("invalid_response", {
    cause: `invalid_string:${context}`,
  });
}

function readNullableString(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    return trimmed ? trimmed : null;
  }

  throw new DashboardDataError("invalid_response");
}

/**
 * Converts the JSONB returned by `get_dashboard_summary()` into the domain
 * shape. Any missing key, wrong type, or invalid timezone is rejected instead
 * of being displayed as a zero.
 */
export function toDashboardSummary(value: Json): DashboardSummary {
  if (!isRecord(value)) {
    throw new DashboardDataError("invalid_response");
  }

  const timeZone = readString(value.time_zone, "time_zone");

  if (!isValidTimeZone(timeZone)) {
    throw new DashboardDataError("timezone_required");
  }

  const asOf = readString(value.as_of, "as_of");

  if (Number.isNaN(Date.parse(asOf))) {
    throw new DashboardDataError("invalid_response");
  }

  return {
    todayAppointments: readFiniteNumber(
      value.today_appointments,
      "today_appointments",
    ),
    completedAppointmentsToday: readFiniteNumber(
      value.completed_appointments_today,
      "completed_appointments_today",
    ),
    upcomingAppointments: readFiniteNumber(
      value.upcoming_appointments,
      "upcoming_appointments",
    ),
    activePatients: readFiniteNumber(value.active_patients, "active_patients"),
    revenueToday: readFiniteNumber(value.revenue_today, "revenue_today"),
    revenueThisMonth: readFiniteNumber(
      value.revenue_this_month,
      "revenue_this_month",
    ),
    outstandingBalance: readFiniteNumber(
      value.outstanding_balance,
      "outstanding_balance",
    ),
    currencyCode: readNullableString(value.currency_code),
    timeZone,
    asOf,
  };
}

export function toDashboardAppointment(
  row: AppointmentRow,
): DashboardAppointment {
  if (!isAppointmentStatus(row.status)) {
    throw new DashboardDataError("invalid_response");
  }

  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: null,
    patientPhone: null,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    reason: row.reason,
  };
}

export function toDashboardInvoice(row: InvoiceRow): DashboardInvoice {
  if (!row.id || !row.issue_date || !isInvoiceStatus(row.invoice_status)) {
    throw new DashboardDataError("invalid_response");
  }

  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    patientId: row.patient_id,
    patientName: null,
    issueDate: row.issue_date,
    totalAmount: readFiniteNumber(row.total_amount, "total_amount"),
    remainingBalance: readFiniteNumber(
      row.remaining_balance,
      "remaining_balance",
    ),
    currencyCode: readNullableString(row.currency_code),
    status: row.invoice_status,
    paymentStatus:
      row.payment_status && isInvoicePaymentStatus(row.payment_status)
        ? row.payment_status
        : null,
  };
}

export function toDashboardPatient(row: PatientRow): DashboardPatient {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
  };
}
