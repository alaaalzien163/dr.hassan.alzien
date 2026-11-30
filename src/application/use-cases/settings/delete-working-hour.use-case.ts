import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";
import { workingHoursIdSchema } from "../../validation/clinic-settings";

export class DeleteWorkingHourUseCase {
  constructor(private readonly repository: WorkingHoursRepository) {}

  async execute(id: string): Promise<Result<void, ClinicDataErrorCode>> {
    if (!workingHoursIdSchema.safeParse(id).success) {
      return err("not_found");
    }

    try {
      await this.repository.delete(id);
      return ok(undefined);
    } catch (error) {
      return err(toClinicErrorCode(error));
    }
  }
}
