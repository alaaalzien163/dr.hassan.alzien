import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Appointment,
  AppointmentCreateInput,
  AppointmentListItem,
  AppointmentListQuery,
  AppointmentListResult,
  AppointmentPatientSummary,
  AppointmentStatusInput,
  AppointmentUpdateInput,
  AppointmentWithPatient,
} from "@/domain/entities/appointment";
import { BLOCKING_APPOINTMENT_STATUSES } from "@/domain/entities/appointment";
import { AppointmentDataError } from "@/domain/errors/appointment-error";
import { isValidUuid } from "@/domain/policies/appointment";
import {
  phoneDigits,
  sanitizePatientSearch,
} from "@/domain/policies/patient";
import type { AppointmentRepository } from "@/domain/repositories/appointment-repository";

import type { Database } from "@/types/database";

import {
  toAppointment,
  toAppointmentListItem,
  toAppointmentPatientSummary,
  toAppointmentWithPatient,
  type AppointmentPatientRowLike,
  type AppointmentRowLike,
} from "./supabase-appointment-mappers";
import {
  toAppointmentDataError,
  toCreateAppointmentError,
  toUpdateAppointmentError,
} from "./supabase-appointment-error";

const APPOINTMENT_COLUMNS =
  "id,patient_id,start_at,end_at,status,reason,notes,cancellation_reason,created_at,updated_at";

const PATIENT_COLUMNS = "id,full_name,phone,email";

const BLOCKING_STATUSES = [...BLOCKING_APPOINTMENT_STATUSES];

export class SupabaseAppointmentRepository implements AppointmentRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async list(query: AppointmentListQuery): Promise<AppointmentListResult> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.client
      .from("appointments")
      .select(APPOINTMENT_COLUMNS, { count: "exact" });

    if (query.from) {
      request = request.gte("start_at", query.from);
    }

    if (query.to) {
      request = request.lt("start_at", query.to);
    }

    if (query.status) {
      request = request.eq("status", query.status);
    }

    if (query.patientSearch) {
      const patientIds = await this.findPatientIds(query.patientSearch);

      if (patientIds.length === 0) {
        return { items: [], total: 0 };
      }

      request = request.in("patient_id", patientIds);
    }

    const { data, error, count } = await request
      .order("start_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      throw toAppointmentDataError(error, "appointments/list");
    }

    const rows = (data ?? []) as unknown as AppointmentRowLike[];
    const patients = await this.loadPatients(rows.map((row) => row.patient_id));

    return {
      items: rows.map((row) =>
        toAppointmentListItem(
          row,
          patients.get(row.patient_id) ?? { full_name: "", phone: "" },
        ),
      ),
      total: count ?? 0,
    };
  }

  async listRange(
    fromIso: string,
    toIso: string,
    limit: number,
  ): Promise<AppointmentListItem[]> {
    const { data, error } = await this.client
      .from("appointments")
      .select(APPOINTMENT_COLUMNS)
      .gte("start_at", fromIso)
      .lt("start_at", toIso)
      .order("start_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(limit);

    if (error) {
      throw toAppointmentDataError(error, "appointments/range");
    }

    const rows = (data ?? []) as unknown as AppointmentRowLike[];
    const patients = await this.loadPatients(rows.map((row) => row.patient_id));

    return rows.map((row) =>
      toAppointmentListItem(
        row,
        patients.get(row.patient_id) ?? { full_name: "", phone: "" },
      ),
    );
  }

  async findById(id: string): Promise<Appointment | null> {
    const { data, error } = await this.client
      .from("appointments")
      .select(APPOINTMENT_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toAppointmentDataError(error, "appointments/find-by-id");
    }

    return data ? toAppointment(data as unknown as AppointmentRowLike) : null;
  }

  async findWithPatient(
    id: string,
  ): Promise<AppointmentWithPatient | null> {
    const appointment = await this.findById(id);

    if (!appointment) {
      return null;
    }

    const patient = await this.findPatientSummary(appointment.patientId);

    return patient ? toAppointmentWithPatient(appointment, patient) : null;
  }

  async hasOverlapping(input: {
    startAt: string;
    endAt: string;
    excludeId?: string;
  }): Promise<boolean> {
    let request = this.client
      .from("appointments")
      .select("id")
      .in("status", BLOCKING_STATUSES)
      .lt("start_at", input.endAt)
      .gt("end_at", input.startAt)
      .limit(1);

    if (input.excludeId) {
      request = request.neq("id", input.excludeId);
    }

    const { data, error } = await request;

    if (error) {
      throw toAppointmentDataError(error, "appointments/overlap");
    }

    return (data ?? []).length > 0;
  }

  async create(input: AppointmentCreateInput): Promise<string> {
    const { data, error } = await this.client.rpc("create_appointment", {
      p_patient_id: input.patientId,
      p_start_at: input.startAt,
      p_end_at: input.endAt,
      p_reason: input.reason,
      p_notes: input.notes,
    });

    if (error) {
      throw toCreateAppointmentError(error, "appointments/create");
    }

    return this.requireAppointmentId(data, "appointments/create");
  }

  async update(input: AppointmentUpdateInput): Promise<string> {
    const { data, error } = await this.client.rpc("update_appointment", {
      p_appointment_id: input.id,
      p_patient_id: input.patientId,
      p_start_at: input.startAt,
      p_end_at: input.endAt,
      p_reason: input.reason,
      p_notes: input.notes,
    });

    if (error) {
      throw toUpdateAppointmentError(error, "appointments/update");
    }

    return this.requireAppointmentId(data, "appointments/update");
  }

  async setStatus(input: AppointmentStatusInput): Promise<string> {
    const { data, error } = await this.client.rpc("set_appointment_status", {
      p_appointment_id: input.id,
      p_new_status: input.status,
      p_reason: input.cancellationReason,
    });

    if (error) {
      throw toAppointmentDataError(error, "appointments/set-status");
    }

    return this.requireAppointmentId(data, "appointments/set-status");
  }

  private requireAppointmentId(data: unknown, context: string): string {
    if (!isValidUuid(data)) {
      console.error(`[${context}] unexpected RPC result`);
      throw new AppointmentDataError("unexpected");
    }

    return data;
  }

  /** Two-step lookup: no embedded PostgREST join has been verified. */
  private async findPatientIds(search: string): Promise<string[]> {
    const term = sanitizePatientSearch(search);

    if (term.length === 0) {
      return [];
    }

    const digits = phoneDigits(term);
    const filters = [`full_name.ilike.%${term}%`];

    if (digits.length >= 3) {
      filters.push(`phone.ilike.%${digits}%`);
    }

    const { data, error } = await this.client
      .from("patients")
      .select("id")
      .or(filters.join(","))
      .limit(50);

    if (error) {
      throw toAppointmentDataError(error, "appointments/patient-search");
    }

    return (data ?? []).map((row) => row.id);
  }

  private async findPatientSummary(
    patientId: string,
  ): Promise<AppointmentPatientSummary | null> {
    const { data, error } = await this.client
      .from("patients")
      .select(PATIENT_COLUMNS)
      .eq("id", patientId)
      .maybeSingle();

    if (error) {
      throw toAppointmentDataError(error, "appointments/patient");
    }

    return data
      ? toAppointmentPatientSummary(data as unknown as AppointmentPatientRowLike)
      : null;
  }

  private async loadPatients(
    ids: readonly string[],
  ): Promise<Map<string, AppointmentPatientRowLike>> {
    const unique = [...new Set(ids)];

    if (unique.length === 0) {
      return new Map();
    }

    const { data, error } = await this.client
      .from("patients")
      .select(PATIENT_COLUMNS)
      .in("id", unique);

    if (error) {
      throw toAppointmentDataError(error, "appointments/patients");
    }

    const map = new Map<string, AppointmentPatientRowLike>();

    for (const row of (data ?? []) as unknown as AppointmentPatientRowLike[]) {
      map.set(row.id, row);
    }

    return map;
  }
}
