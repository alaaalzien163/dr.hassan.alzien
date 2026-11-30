import type { Service } from "@/domain/entities/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";

import { err, ok, type Result } from "../../result";
import { toServiceDataErrorCode, type ServiceError } from "../../service-error";
import {
  serviceIdSchema,
  serviceUpdatedAtSchema,
  type ServiceFormValues,
} from "../../validation/service";

import { parseServiceForm } from "./service-input";

export interface UpdateServiceInput {
  readonly serviceId: string;
  /** `updated_at` the editor loaded; the concurrency token, not authorization. */
  readonly expectedUpdatedAt: string;
  readonly values: ServiceFormValues;
}

export class UpdateServiceUseCase {
  constructor(private readonly repository: ServiceRepository) {}

  async execute(
    input: UpdateServiceInput,
  ): Promise<Result<Service, ServiceError>> {
    if (!serviceIdSchema.safeParse(input.serviceId).success) {
      return err({ type: "data", code: "not_found" });
    }

    if (!serviceUpdatedAtSchema.safeParse(input.expectedUpdatedAt).success) {
      // Without a token the edit cannot be proven current, so ask for a reload.
      return err({ type: "data", code: "conflict" });
    }

    const values = parseServiceForm(input.values);

    if (!values.ok) {
      return values;
    }

    try {
      return ok(
        await this.repository.update(
          input.serviceId,
          values.value,
          input.expectedUpdatedAt,
        ),
      );
    } catch (error) {
      return err({ type: "data", code: toServiceDataErrorCode(error) });
    }
  }
}
