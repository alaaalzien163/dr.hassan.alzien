import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type { ClinicDataErrorCode } from "@/domain/errors/clinic-data-error";
import type { ClinicAssetRepository } from "@/domain/repositories/clinic-asset-repository";
import type { ClinicSettingsRepository } from "@/domain/repositories/clinic-settings-repository";

import { err, ok, type Result } from "../../result";
import { toClinicErrorCode } from "../../clinic-error";
import {
  logoExtension,
  validateLogoUpload,
  type LogoValidationError,
} from "../../validation/clinic-logo";

export type UploadClinicLogoFailure =
  | { type: "validation"; code: LogoValidationError }
  | { type: "repository"; code: ClinicDataErrorCode };

/**
 * Safe replacement sequence:
 * 1. upload the new object,
 * 2. persist its path,
 * 3. remove the new object if persistence fails,
 * 4. remove the previous object only after a successful persist.
 */
export class UploadClinicLogoUseCase {
  constructor(
    private readonly settingsRepository: ClinicSettingsRepository,
    private readonly assetRepository: ClinicAssetRepository,
  ) {}

  async execute(input: {
    size: number;
    declaredType: string;
    bytes: Uint8Array;
  }): Promise<
    Result<{ settings: ClinicSettings; logoPath: string }, UploadClinicLogoFailure>
  > {
    const type = validateLogoUpload(input);

    if (
      type === "logo_missing" ||
      type === "logo_too_large" ||
      type === "logo_type_invalid"
    ) {
      return err({ type: "validation", code: type });
    }

    let previous: ClinicSettings;

    try {
      previous =
        (await this.settingsRepository.findSingleton()) ??
        (await this.settingsRepository.createSingleton());
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }

    const path = `clinic/logo/${crypto.randomUUID()}.${logoExtension(type)}`;

    try {
      await this.assetRepository.upload(path, {
        bytes: input.bytes,
        contentType: type,
      });
    } catch (error) {
      return err({ type: "repository", code: toClinicErrorCode(error) });
    }

    let settings: ClinicSettings;

    try {
      settings = await this.settingsRepository.update({ logoPath: path });
    } catch (error) {
      // The database still points at the old logo; drop the orphan object.
      try {
        await this.assetRepository.remove(path);
      } catch {
        console.error("[clinic-settings] failed to remove the new logo object");
      }

      return err({ type: "repository", code: toClinicErrorCode(error) });
    }

    if (previous.logoPath && previous.logoPath !== path) {
      try {
        await this.assetRepository.remove(previous.logoPath);
      } catch {
        // Cleanup failure must not corrupt the saved settings record.
        console.error("[clinic-settings] failed to remove the previous logo");
      }
    }

    return ok({ settings, logoPath: path });
  }
}
