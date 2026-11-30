import type { Service } from "@/domain/entities/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";

import { err, ok, type Result } from "../../result";
import { toServiceDataErrorCode, type ServiceError } from "../../service-error";
import { serviceIdSchema } from "../../validation/service";

export class GetServiceUseCase {
  constructor(private readonly repository: ServiceRepository) {}

  async execute(serviceId: string): Promise<Result<Service, ServiceError>> {
    if (!serviceIdSchema.safeParse(serviceId).success) {
      return err({ type: "data", code: "not_found" });
    }

    try {
      const service = await this.repository.findById(serviceId);

      return service
        ? ok(service)
        : err({ type: "data", code: "not_found" });
    } catch (error) {
      return err({ type: "data", code: toServiceDataErrorCode(error) });
    }
  }
}
