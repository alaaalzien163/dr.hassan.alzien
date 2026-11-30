import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  WorkingHours,
  WorkingHoursInput,
} from "@/domain/entities/working-hours";
import { ClinicDataError } from "@/domain/errors/clinic-data-error";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import type { Database } from "@/types/database";

import { toClinicDataError } from "./supabase-clinic-error";
import {
  toWorkingHours,
  toWorkingHoursInsert,
  toWorkingHoursUpdate,
} from "./supabase-clinic-mappers";

export class SupabaseWorkingHoursRepository
  implements WorkingHoursRepository
{
  constructor(private readonly client: SupabaseClient<Database>) {}

  async listAll(): Promise<WorkingHours[]> {
    const { data, error } = await this.client
      .from("clinic_working_hours")
      .select("*")
      .order("weekday", { ascending: true })
      .order("opens_at", { ascending: true });

    if (error) {
      throw toClinicDataError(error, "working-hours");
    }

    return (data ?? []).map(toWorkingHours);
  }

  async create(input: WorkingHoursInput): Promise<WorkingHours> {
    const { data, error } = await this.client
      .from("clinic_working_hours")
      .insert(toWorkingHoursInsert(input))
      .select("*")
      .single();

    if (error) {
      throw toClinicDataError(error, "working-hours");
    }

    return toWorkingHours(data);
  }

  async update(id: string, input: WorkingHoursInput): Promise<WorkingHours> {
    const { data, error } = await this.client
      .from("clinic_working_hours")
      .update(toWorkingHoursUpdate(input))
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      throw toClinicDataError(error, "working-hours");
    }

    return toWorkingHours(data);
  }

  async delete(id: string): Promise<void> {
    const { data, error } = await this.client
      .from("clinic_working_hours")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) {
      throw toClinicDataError(error, "working-hours");
    }

    if (!data || data.length === 0) {
      throw new ClinicDataError("not_found");
    }
  }
}
