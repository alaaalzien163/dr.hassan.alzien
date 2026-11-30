export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

/**
 * A single appointment row enriched with the minimum patient data needed by
 * the dashboard. Patient fields stay nullable because the relationship may be
 * unavailable even when the appointment itself is readable.
 */
export interface DashboardAppointment {
  readonly id: string;
  readonly patientId: string;
  readonly patientName: string | null;
  readonly patientPhone: string | null;
  readonly startAt: string;
  readonly endAt: string;
  readonly status: AppointmentStatus;
  readonly reason: string | null;
}
