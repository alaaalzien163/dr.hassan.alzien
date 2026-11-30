import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { WorkingHours } from "@/domain/entities/working-hours";
import {
  findOverlappingPeriod,
  isWeekday,
} from "@/domain/policies/working-hours";
import type { WorkingHoursRepository } from "@/domain/repositories/working-hours-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";
import {
  mapWorkingHoursFieldErrors,
  workingHoursIdSchema,
  workingHoursSchema,
  type SettingsFieldError,
  type WorkingHoursField,
} from "../../validation/clinic-settings";

export type SaveWorkingHoursFailure =
  | {
      type: "validation";
      fieldErrors: Partial<Record<WorkingHoursField, SettingsFieldError>>;
    }
  | { type: "repository"; code: ClinicDataErrorCode };

export interface SaveWorkingHoursInput {
  /** Present when editing an existing period, absent when adding a new one. */
  id?: string;
  weekday: number;
  opensAt: string;
  closesAt: string;
}

export class SaveWorkingHoursUseCase {
  constructor(private readonly repository: WorkingHoursRepository) {}

  async execute(
    input: SaveWorkingHoursInput,
  ): Promise<Result<WorkingHours, SaveWorkingHoursFailure>> {
    const parsed = workingHoursSchema.safeParse(input);

    if (!parsed.success) {
      return err({
        type: "validation",
        fieldErrors: mapWorkingHoursFieldErrors(parsed.error),
      });
    }

    const isUpdate = Boolean(input.id);

    if (isUpdate && !workingHoursIdSchema.safeParse(input.id).success) {
      return err({ type: "repository", code: "not_found" });
    }

    const weekday = parsed.data.weekday;

    if (!isWeekday(weekday)) {
      return err({
        type: "validation",
        fieldErrors: { weekday: "weekday" },
      });
    }

    const candidate = {
      weekday,
      opensAt: parsed.data.opensAt,
      closesAt: parsed.data.closesAt,
    };

    let existing: WorkingHours[];

    try {
      existing = await this.repository.listAll();
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }

    if (findOverlappingPeriod(candidate, existing, input.id)) {
      // The database trigger is still the final authority, but this gives a
      // clear localized message before attempting the write.
      return err({ type: "repository", code: "overlap" });
    }

    try {
      const saved =
        isUpdate && input.id
          ? await this.repository.update(input.id, candidate)
          : await this.repository.create(candidate);

      return ok(saved);
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }
  }
}
