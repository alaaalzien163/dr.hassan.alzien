import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { WorkingHours } from "@/domain/entities/working-hours";
import { sortWorkingHours } from "@/domain/policies/working-hours";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";

export class GetWorkingHoursUseCase {
  constructor(private readonly repository: WorkingHoursRepository) {}

  async execute(): Promise<Result<WorkingHours[], ClinicDataErrorCode>> {
    try {
      return ok(sortWorkingHours(await this.repository.listAll()));
    } catch (error) {
      return err(toClinicErrorCode(error));
    }
  }
}
