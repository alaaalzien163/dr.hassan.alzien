import type { PatientDuplicateCandidate } from "@/domain/entities/patient";
import type { PatientDataErrorCode } from "@/domain/errors/patient-error";
import type { PatientRepository } from "@/domain/repositories/patient-repository";

import { err, ok, type Result } from "../../result";
import { toPatientErrorCode } from "../../patient-error";
import {
  normalizePatientName,
  normalizePhoneNumber,
  phoneDigits,
  sanitizePatientSearch,
} from "@/domain/policies/patient";

/**
 * Duplicate detection is a warning only. It never blocks creation and never
 * merges records, because family members may legitimately share a phone.
 */
export class CheckPossibleDuplicatePatientUseCase {
  constructor(private readonly repository: PatientRepository) {}

  async execute(input: {
    fullName: string;
    phone: string;
    excludeId?: string;
  }): Promise<Result<PatientDuplicateCandidate[], PatientDataErrorCode>> {
    const fullName = normalizePatientName(input.fullName);
    const phone = normalizePhoneNumber(input.phone);

    if (phoneDigits(phone).length < 5) {
      return ok([]);
    }

    try {
      return ok(
        await this.repository.findPossibleDuplicates({
          fullName: sanitizePatientSearch(fullName),
          phone,
          excludeId: input.excludeId,
        }),
      );
    } catch (error) {
      return err(toPatientErrorCode(error));
    }
  }
}
