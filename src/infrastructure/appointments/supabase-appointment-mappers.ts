import type {
  Appointment,
  AppointmentListItem,
  AppointmentPatientSummary,
  AppointmentWithPatient,
} from "@/domain/entities/appointment";
import { AppointmentDataError } from "@/domain/errors/appointment-error";
import { isAppointmentStatus } from "@/domain/policies/appointment";

export interface AppointmentRowLike {
  id: string;
  patient_id: string;
  start_at: string;
  end_at: string;
  status: string;
  reason: string | null;
  notes: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentPatientRowLike {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
}

export function toAppointment(row: AppointmentRowLike): Appointment {
  if (!isAppointmentStatus(row.status)) {
    throw new AppointmentDataError("unexpected");
  }

  return {
    id: row.id,
    patientId: row.patient_id,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    reason: row.reason,
    notes: row.notes,
    cancellationReason: row.cancellation_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toAppointmentPatientSummary(
  row: AppointmentPatientRowLike,
): AppointmentPatientSummary {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
  };
}

export function toAppointmentWithPatient(
  appointment: Appointment,
  patient: AppointmentPatientSummary,
): AppointmentWithPatient {
  return { ...appointment, patient };
}

export function toAppointmentListItem(
  row: AppointmentRowLike,
  patient: Pick<AppointmentPatientRowLike, "full_name" | "phone">,
): AppointmentListItem {
  if (!isAppointmentStatus(row.status)) {
    throw new AppointmentDataError("unexpected");
  }

  return {
    id: row.id,
    patientId: row.patient_id,
    patientName: patient.full_name,
    patientPhone: patient.phone,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    reason: row.reason,
  };
}
