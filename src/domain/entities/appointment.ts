/**
 * Appointment domain model.
 *
 * Instants (`startAt` / `endAt`) are stored as UTC ISO strings. The clinic
 * timezone is applied only when a wall-clock value is needed for input or
 * display, so a stored appointment never shifts with the browser timezone.
 */
export const APPOINTMENT_STATUSES = [
  "scheduled",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/**
 * Statuses that occupy a time slot. Mirrors the database exclusion constraint
 * `appointments_no_overlap`, which only covers these two values.
 */
export const BLOCKING_APPOINTMENT_STATUSES = [
  "scheduled",
  "confirmed",
] as const;

/** Statuses `set_appointment_status` treats as final. */
export const FINAL_APPOINTMENT_STATUSES = [
  "completed",
  "cancelled",
  "no_show",
] as const;

export interface Appointment {
  readonly id: string;
  readonly patientId: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly status: AppointmentStatus;
  readonly reason: string | null;
  readonly notes: string | null;
  readonly cancellationReason: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AppointmentPatientSummary {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
}

export interface AppointmentWithPatient extends Appointment {
  readonly patient: AppointmentPatientSummary;
}

/** Flat shape used by the calendar, the list and the conflict check. */
export interface AppointmentListItem {
  readonly id: string;
  readonly patientId: string;
  readonly patientName: string;
  readonly patientPhone: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly status: AppointmentStatus;
  readonly reason: string | null;
}

export interface AppointmentCreateInput {
  readonly patientId: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly reason: string | null;
  readonly notes: string | null;
}

export interface AppointmentUpdateInput extends AppointmentCreateInput {
  readonly id: string;
}

export interface AppointmentStatusInput {
  readonly id: string;
  readonly status: AppointmentStatus;
  readonly cancellationReason: string | null;
}

export type AppointmentView = "day" | "week" | "list";

export interface AppointmentListQuery {
  /** Inclusive lower bound as a UTC ISO instant. */
  readonly from: string | null;
  /** Exclusive upper bound as a UTC ISO instant. */
  readonly to: string | null;
  readonly status: AppointmentStatus | null;
  readonly patientSearch: string | null;
  readonly page: number;
  readonly pageSize: number;
}

export interface AppointmentListResult {
  readonly items: readonly AppointmentListItem[];
  readonly total: number;
}

/** Minimal patient shape for the appointment selector. */
export interface SelectablePatient {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
}
