import type { Service } from "@/domain/entities/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";

import { err, ok, type Result } from "../../result";
import { toServiceDataErrorCode, type ServiceError } from "../../service-error";
import type { ServiceFormValues } from "../../validation/service";

import { parseServiceForm } from "./service-input";

export class CreateServiceUseCase {
  constructor(private readonly repository: ServiceRepository) {}

  async execute(
    values: ServiceFormValues,
  ): Promise<Result<Service, ServiceError>> {
    const input = parseServiceForm(values);

    if (!input.ok) {
      return input;
    }

    try {
      return ok(await this.repository.create(input.value));
    } catch (error) {
      return err({ type: "data", code: toServiceDataErrorCode(error) });
    }
  }
}
