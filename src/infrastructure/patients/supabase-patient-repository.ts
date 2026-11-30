import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Patient,
  PatientAppointment,
  PatientDuplicateCandidate,
  PatientInput,
  PatientInvoice,
  PatientListQuery,
  PatientListResult,
} from "@/domain/entities/patient";
import { PatientDataError } from "@/domain/errors/patient-error";
import {
  isValidPatientPhotoPath,
  phoneDigits,
} from "@/domain/policies/patient";
import type {
  PatientDuplicateQuery,
  PatientEditablePatch,
  PatientRepository,
} from "@/domain/repositories/patient-repository";

import type { Database } from "@/types/database";

import { toPatientDataError } from "./supabase-patient-error";
import {
  toPatient,
  toPatientAppointment,
  toPatientDuplicateCandidate,
  toPatientInvoice,
  toPatientListItem,
  type PatientAppointmentRowLike,
  type PatientInvoiceRowLike,
  type PatientRowLike,
} from "./supabase-patient-mappers";

const PATIENT_COLUMNS =
  "id,full_name,phone,email,date_of_birth,gender,address,notes,photo_path,archived_at,created_at,updated_at";

const PATIENT_LIST_COLUMNS =
  "id,full_name,phone,email,gender,photo_path,archived_at,created_at";

/** Strips characters that carry meaning inside a PostgREST `or` filter. */
function sanitizeSearchTerm(value: string): string {
  return value.replace(/[%_,()"'\\]/g, " ").replace(/\s+/g, " ").trim();
}

export class SupabasePatientRepository implements PatientRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async list(query: PatientListQuery): Promise<PatientListResult> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.client
      .from("patients")
      .select(PATIENT_LIST_COLUMNS, { count: "exact" });

    request =
      query.status === "archived"
        ? request.not("archived_at", "is", null)
        : request.is("archived_at", null);

    const term = query.search ? sanitizeSearchTerm(query.search) : "";
    const digits = phoneDigits(term);

    if (term) {
      const filters = [`full_name.ilike.%${term}%`];

      if (digits.length >= 3) {
        filters.push(`phone.ilike.%${digits}%`);
      }

      request = request.or(filters.join(","));
    }

    const { data, error, count } = await request
      .order("full_name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      throw toPatientDataError(error, "patients/list");
    }

    return {
      items: (data ?? []).map((row) =>
        toPatientListItem(row as unknown as PatientRowLike),
      ),
      total: count ?? 0,
    };
  }

  async countActive(): Promise<number> {
    const { count, error } = await this.client
      .from("patients")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null);

    if (error) {
      throw toPatientDataError(error, "patients/count-active");
    }

    return count ?? 0;
  }

  async findById(id: string): Promise<Patient | null> {
    const { data, error } = await this.client
      .from("patients")
      .select(PATIENT_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toPatientDataError(error, "patients/find-by-id");
    }

    return data ? toPatient(data as unknown as PatientRowLike) : null;
  }

  async findPossibleDuplicates(
    query: PatientDuplicateQuery,
  ): Promise<PatientDuplicateCandidate[]> {
    const digits = phoneDigits(query.phone);

    if (digits.length < 5) {
      return [];
    }

    let request = this.client
      .from("patients")
      .select("id,full_name,phone,archived_at")
      .ilike("phone", `%${digits}%`)
      .limit(5);

    if (query.excludeId) {
      request = request.neq("id", query.excludeId);
    }

    const { data, error } = await request;

    if (error) {
      throw toPatientDataError(error, "patients/duplicates");
    }

    return (data ?? [])
      .map((row) =>
        toPatientDuplicateCandidate(row as unknown as PatientRowLike, {
          fullName: query.fullName,
          phone: query.phone,
        }),
      )
      .filter((candidate): candidate is PatientDuplicateCandidate =>
        Boolean(candidate),
      );
  }

  async create(input: PatientInput): Promise<Patient> {
    const { data, error } = await this.client
      .from("patients")
      .insert({
        full_name: input.fullName,
        phone: input.phone,
        email: input.email,
        date_of_birth: input.dateOfBirth,
        gender: input.gender,
        address: input.address,
        notes: input.notes,
      })
      .select(PATIENT_COLUMNS)
      .single();

    if (error) {
      throw toPatientDataError(error, "patients/create");
    }

    return toPatient(data as unknown as PatientRowLike);
  }

  async update(id: string, patch: PatientEditablePatch): Promise<Patient> {
    const update: Database["public"]["Tables"]["patients"]["Update"] = {};

    if (patch.fullName !== undefined) update.full_name = patch.fullName;
    if (patch.phone !== undefined) update.phone = patch.phone;
    if (patch.email !== undefined) update.email = patch.email;
    if (patch.dateOfBirth !== undefined) update.date_of_birth = patch.dateOfBirth;
    if (patch.gender !== undefined) update.gender = patch.gender;
    if (patch.address !== undefined) update.address = patch.address;
    if (patch.notes !== undefined) update.notes = patch.notes;
    if (patch.updatedAt !== undefined) update.updated_at = patch.updatedAt;

    const { data, error } = await this.client
      .from("patients")
      .update(update)
      .eq("id", id)
      .select(PATIENT_COLUMNS)
      .single();

    if (error) {
      throw toPatientDataError(error, "patients/update");
    }

    return toPatient(data as unknown as PatientRowLike);
  }

  async setArchivedAt(id: string, archivedAt: string | null): Promise<Patient> {
    const { data, error } = await this.client
      .from("patients")
      .update({ archived_at: archivedAt, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(PATIENT_COLUMNS)
      .single();

    if (error) {
      throw toPatientDataError(error, "patients/set-archived");
    }

    return toPatient(data as unknown as PatientRowLike);
  }

  async setPhotoPath(id: string, photoPath: string | null): Promise<Patient> {
    if (photoPath !== null && !isValidPatientPhotoPath(photoPath)) {
      throw new PatientDataError("invalid_path");
    }

    const { data, error } = await this.client
      .from("patients")
      .update({ photo_path: photoPath, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(PATIENT_COLUMNS)
      .single();

    if (error) {
      throw toPatientDataError(error, "patients/set-photo");
    }

    return toPatient(data as unknown as PatientRowLike);
  }

  async listAppointments(
    patientId: string,
    limit: number,
  ): Promise<PatientAppointment[]> {
    const { data, error } = await this.client
      .from("appointments")
      .select("id,start_at,end_at,status,reason")
      .eq("patient_id", patientId)
      .order("start_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw toPatientDataError(error, "patients/appointments");
    }

    return (data ?? []).map((row) =>
      toPatientAppointment(row as unknown as PatientAppointmentRowLike),
    );
  }

  async listInvoices(
    patientId: string,
    limit: number,
  ): Promise<PatientInvoice[]> {
    const { data, error } = await this.client
      .from("invoices")
      .select("id,invoice_number,issue_date,status,total_amount,currency_code")
      .eq("patient_id", patientId)
      .order("issue_date", { ascending: false })
      .limit(limit);

    if (error) {
      throw toPatientDataError(error, "patients/invoices");
    }

    return (data ?? []).map((row) =>
      toPatientInvoice(row as unknown as PatientInvoiceRowLike),
    );
  }
}
