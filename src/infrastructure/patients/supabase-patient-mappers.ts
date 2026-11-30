import type {
  Patient,
  PatientAppointment,
  PatientAppointmentStatus,
  PatientDuplicateCandidate,
  PatientGender,
  PatientInvoice,
  PatientInvoiceStatus,
  PatientListItem,
} from "@/domain/entities/patient";
import { PatientDataError } from "@/domain/errors/patient-error";
import {
  isPatientGender,
  namesAreSimilar,
  normalizePhoneNumber,
} from "@/domain/policies/patient";

export interface PatientRowLike {
  id?: unknown;
  full_name?: unknown;
  phone?: unknown;
  email?: unknown;
  date_of_birth?: unknown;
  gender?: unknown;
  address?: unknown;
  notes?: unknown;
  photo_path?: unknown;
  archived_at?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
}

export interface PatientAppointmentRowLike {
  id?: unknown;
  start_at?: unknown;
  end_at?: unknown;
  status?: unknown;
  reason?: unknown;
}

export interface PatientInvoiceRowLike {
  id?: unknown;
  invoice_number?: unknown;
  issue_date?: unknown;
  /** `invoices.status`; `invoice_status` is accepted for the balances view. */
  status?: unknown;
  invoice_status?: unknown;
  total_amount?: unknown;
  currency_code?: unknown;
}

const APPOINTMENT_STATUSES: readonly PatientAppointmentStatus[] = [
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
];

const INVOICE_STATUSES: readonly PatientInvoiceStatus[] = [
  "draft",
  "issued",
  "void",
];

function invalid(): never {
  throw new PatientDataError("unexpected");
}

function requireString(value: unknown): string {
  return typeof value === "string" ? value : invalid();
}

function optionalString(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  return typeof value === "string" ? value : invalid();
}

function optionalNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return invalid();
}

function toGender(value: unknown): PatientGender | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string" && isPatientGender(value)) {
    return value;
  }

  return invalid();
}

export function toPatient(row: PatientRowLike): Patient {
  return {
    id: requireString(row.id),
    fullName: requireString(row.full_name),
    phone: requireString(row.phone),
    email: optionalString(row.email),
    dateOfBirth: optionalString(row.date_of_birth),
    gender: toGender(row.gender),
    address: optionalString(row.address),
    notes: optionalString(row.notes),
    photoPath: optionalString(row.photo_path),
    archivedAt: optionalString(row.archived_at),
    createdAt: requireString(row.created_at),
    updatedAt: requireString(row.updated_at),
  };
}

export function toPatientListItem(row: PatientRowLike): PatientListItem {
  return {
    id: requireString(row.id),
    fullName: requireString(row.full_name),
    phone: requireString(row.phone),
    email: optionalString(row.email),
    gender: toGender(row.gender),
    photoPath: optionalString(row.photo_path),
    archivedAt: optionalString(row.archived_at),
    createdAt: requireString(row.created_at),
  };
}

export function toPatientAppointment(
  row: PatientAppointmentRowLike,
): PatientAppointment {
  const status = requireString(row.status);

  if (!(APPOINTMENT_STATUSES as readonly string[]).includes(status)) {
    invalid();
  }

  return {
    id: requireString(row.id),
    startAt: requireString(row.start_at),
    endAt: requireString(row.end_at),
    status: status as PatientAppointmentStatus,
    reason: optionalString(row.reason),
  };
}

export function toPatientInvoice(row: PatientInvoiceRowLike): PatientInvoice {
  const status = requireString(row.status ?? row.invoice_status);

  if (!(INVOICE_STATUSES as readonly string[]).includes(status)) {
    invalid();
  }

  return {
    id: requireString(row.id),
    invoiceNumber: optionalString(row.invoice_number),
    issueDate: requireString(row.issue_date),
    status: status as PatientInvoiceStatus,
    totalAmount: optionalNumber(row.total_amount),
    currencyCode: optionalString(row.currency_code),
  };
}

/**
 * Returns null when the candidate's normalized phone does not match, because
 * sharing a phone with a different number format is not a duplicate signal.
 */
export function toPatientDuplicateCandidate(
  row: PatientRowLike,
  input: { fullName: string; phone: string },
): PatientDuplicateCandidate | null {
  const phone = requireString(row.phone);

  if (normalizePhoneNumber(phone) !== normalizePhoneNumber(input.phone)) {
    return null;
  }

  const fullName = requireString(row.full_name);

  return {
    id: requireString(row.id),
    fullName,
    phone,
    archivedAt: optionalString(row.archived_at),
    match: namesAreSimilar(input.fullName, fullName)
      ? "name_and_phone"
      : "phone",
  };
}
