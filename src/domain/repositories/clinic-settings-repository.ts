import type {
  ClinicSettings,
  ClinicSettingsPatch,
} from "../entities/clinic-settings";

export interface ClinicSettingsRepository {
  /** Returns the singleton row (`id = true`) or null when it does not exist. */
  findSingleton(): Promise<ClinicSettings | null>;
  /** Creates the singleton row with `id = true` and returns it. */
  createSingleton(): Promise<ClinicSettings>;
  update(patch: ClinicSettingsPatch): Promise<ClinicSettings>;
}
