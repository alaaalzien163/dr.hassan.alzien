/**
 * Patient domain model.
 *
 * `archived_at` is the only supported removal mechanism: a NULL value means an
 * active patient, any timestamp means archived. Records are never deleted.
 */
export const PATIENT_GENDERS = [
  "female",
  "male",
  "other",
  "prefer_not_to_say",
] as const;

export type PatientGender = (typeof PATIENT_GENDERS)[number];

export type PatientStatus = "active" | "archived";

export type PatientAppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type PatientInvoiceStatus = "draft" | "issued" | "void";

export interface Patient {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
  readonly dateOfBirth: string | null;
  readonly gender: PatientGender | null;
  readonly address: string | null;
  readonly notes: string | null;
  readonly photoPath: string | null;
  readonly archivedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PatientListItem {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
  readonly gender: PatientGender | null;
  readonly photoPath: string | null;
  readonly archivedAt: string | null;
  readonly createdAt: string;
}

export interface PatientInput {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
  readonly dateOfBirth: string | null;
  readonly gender: PatientGender | null;
  readonly address: string | null;
  readonly notes: string | null;
}

export interface PatientListQuery {
  readonly search: string | null;
  readonly status: PatientStatus;
  readonly page: number;
  readonly pageSize: number;
}

export interface PatientListResult {
  readonly items: readonly PatientListItem[];
  readonly total: number;
}

export interface PatientAppointment {
  readonly id: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly status: PatientAppointmentStatus;
  readonly reason: string | null;
}

export interface PatientInvoice {
  readonly id: string;
  readonly invoiceNumber: string | null;
  readonly issueDate: string;
  readonly status: PatientInvoiceStatus;
  readonly totalAmount: number;
  readonly currencyCode: string | null;
}

export type PatientDuplicateMatch = "phone" | "name_and_phone";

export interface PatientDuplicateCandidate {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly archivedAt: string | null;
  readonly match: PatientDuplicateMatch;
}
