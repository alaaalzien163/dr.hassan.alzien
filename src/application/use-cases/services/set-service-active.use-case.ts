import type { Service } from "@/domain/entities/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";

import { err, ok, type Result } from "../../result";
import { toServiceDataErrorCode, type ServiceError } from "../../service-error";
import { setServiceActiveSchema } from "../../validation/service";

export interface SetServiceActiveInput {
  readonly serviceId: string;
  readonly isActive: boolean;
}

/**
 * Activation is the only removal path: `authenticated` has no DELETE grant on
 * `services`, and invoice items reference services with `ON DELETE SET NULL`.
 */
export class SetServiceActiveUseCase {
  constructor(private readonly repository: ServiceRepository) {}

  async execute(
    input: SetServiceActiveInput,
  ): Promise<Result<Service, ServiceError>> {
    const parsed = setServiceActiveSchema.safeParse(input);

    if (!parsed.success) {
      const idIsInvalid = parsed.error.issues.some(
        (issue) => issue.path[0] === "serviceId",
      );

      return err({
        type: "data",
        code: idIsInvalid ? "not_found" : "unexpected",
      });
    }

    try {
      return ok(
        await this.repository.setActive(
          parsed.data.serviceId,
          parsed.data.isActive,
        ),
      );
    } catch (error) {
      return err({ type: "data", code: toServiceDataErrorCode(error) });
    }
  }
}
