import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";

/**
 * Reads the singleton settings row, creating it on first use so the clinic can
 * start from an honest empty configuration instead of a fabricated one.
 */
export class GetClinicSettingsUseCase {
  constructor(private readonly repository: ClinicSettingsRepository) {}

  async execute(): Promise<Result<ClinicSettings, ClinicDataErrorCode>> {
    try {
      const existing = await this.repository.findSingleton();

      if (existing) {
        return ok(existing);
      }

      return ok(await this.repository.createSingleton());
    } catch (error) {
      return err(toClinicErrorCode(error));
    }
  }
}
