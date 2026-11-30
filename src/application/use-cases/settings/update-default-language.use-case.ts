import type { ClinicLanguage } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";
import { defaultLanguageSchema } from "../../validation/clinic-settings";

export type UpdateDefaultLanguageFailure =
  | { type: "validation" }
  | { type: "repository"; code: ClinicDataErrorCode };

export class UpdateDefaultLanguageUseCase {
  constructor(private readonly repository: ClinicSettingsRepository) {}

  async execute(
    value: string,
  ): Promise<Result<ClinicLanguage, UpdateDefaultLanguageFailure>> {
    const parsed = defaultLanguageSchema.safeParse(value);

    if (!parsed.success) {
      return err({ type: "validation" });
    }

    try {
      const settings = await this.repository.update({
        defaultLanguage: parsed.data,
      });

      return ok(settings.defaultLanguage ?? parsed.data);
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }
  }
}
