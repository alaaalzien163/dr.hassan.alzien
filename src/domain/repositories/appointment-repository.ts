import type {
  Appointment,
  AppointmentCreateInput,
  AppointmentListItem,
  AppointmentListQuery,
  AppointmentListResult,
  AppointmentStatusInput,
  AppointmentUpdateInput,
  AppointmentWithPatient,
} from "../entities/appointment";

/**
 * Appointment persistence contract.
 *
 * Reads may use direct PostgREST queries. Every write MUST go through the
 * database RPCs (`create_appointment`, `update_appointment`,
 * `set_appointment_status`); no implementation may insert, update or delete an
 * appointment row directly.
 */
export interface AppointmentRepository {
  list(query: AppointmentListQuery): Promise<AppointmentListResult>;

  /** Bounded calendar range query ordered by start time. */
  listRange(
    fromIso: string,
    toIso: string,
    limit: number,
  ): Promise<AppointmentListItem[]>;

  findById(id: string): Promise<Appointment | null>;

  findWithPatient(id: string): Promise<AppointmentWithPatient | null>;

  /** Advisory pre-check; the database exclusion constraint stays authoritative. */
  hasOverlapping(input: {
    startAt: string;
    endAt: string;
    excludeId?: string;
  }): Promise<boolean>;

  create(input: AppointmentCreateInput): Promise<string>;

  update(input: AppointmentUpdateInput): Promise<string>;

  setStatus(input: AppointmentStatusInput): Promise<string>;
}
