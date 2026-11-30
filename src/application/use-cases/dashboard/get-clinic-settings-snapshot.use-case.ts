import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import { toClinicErrorCode } from "../../clinic-error";
import { err, ok, type Result } from "../../result";

/**
 * Read-only settings snapshot for the dashboard.
 *
 * Unlike the settings page use case, this never creates the singleton row.
 * A missing row is a normal setup state for the dashboard, not a reason to
 * write from a read-only page.
 */
export class GetClinicSettingsSnapshotUseCase {
  constructor(private readonly repository: ClinicSettingsRepository) {}

  async execute(): Promise<
    Result<ClinicSettings | null, ClinicDataErrorCode>
  > {
    try {
      return ok(await this.repository.findSingleton());
    } catch (error) {
      return err(toClinicErrorCode(error));
    }
  }
}
