import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  ClinicSettings,
  ClinicSettingsPatch,
} from "@/domain/entities/clinic-settings";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import type { Database } from "@/types/database";

import { toClinicDataError } from "./supabase-clinic-error";
import {
  toClinicSettings,
  toClinicSettingsUpdate,
} from "./supabase-clinic-mappers";

export class SupabaseClinicSettingsRepository
  implements ClinicSettingsRepository
{
  constructor(private readonly client: SupabaseClient<Database>) {}

  async findSingleton(): Promise<ClinicSettings | null> {
    const { data, error } = await this.client
      .from("clinic_settings")
      .select("*")
      .eq("id", true)
      .maybeSingle();

    if (error) {
      throw toClinicDataError(error, "clinic-settings");
    }

    return data ? toClinicSettings(data) : null;
  }

  async createSingleton(): Promise<ClinicSettings> {
    const { data, error } = await this.client
      .from("clinic_settings")
      .insert({ id: true })
      .select("*")
      .single();

    if (error) {
      // Two concurrent first loads can race on the primary key. The row now
      // exists, so return it instead of failing the page.
      if (error.code === "23505") {
        const existing = await this.findSingleton();

        if (existing) {
          return existing;
        }
      }

      throw toClinicDataError(error, "clinic-settings");
    }

    return toClinicSettings(data);
  }

  async update(patch: ClinicSettingsPatch): Promise<ClinicSettings> {
    const { data, error } = await this.client
      .from("clinic_settings")
      .update(toClinicSettingsUpdate(patch))
      .eq("id", true)
      .select("*")
      .single();

    if (error) {
      throw toClinicDataError(error, "clinic-settings");
    }

    return toClinicSettings(data);
  }
}
