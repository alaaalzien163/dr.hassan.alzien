"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { UpdateServiceUseCase } from "@/application/use-cases/services/update-service.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createServiceServices } from "@/presentation/server/services";

import {
  readFormString,
  readServiceFormValues,
  resolveServiceActionLocale,
} from "./action-context";
import { toServiceErrorCode } from "./error-mapping";
import type { ServiceActionState } from "./service-action-types";

export async function updateServiceAction(
  _previousState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const locale = await resolveServiceActionLocale(formData);
  const serviceId = readFormString(formData, "serviceId");
  const expectedUpdatedAt = readFormString(formData, "updatedAt");

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createServiceServices();
    const result = await new UpdateServiceUseCase(services.services).execute({
      serviceId,
      expectedUpdatedAt,
      values: readServiceFormValues(formData),
    });

    if (!result.ok) {
      return result.error.type === "validation"
        ? {
            status: "error",
            errorCode: "validation",
            fieldErrors: result.error.fieldErrors,
          }
        : {
            status: "error",
            errorCode: toServiceErrorCode(result.error.code),
          };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/services`);
  revalidatePath(`/${locale}/services/${serviceId}`);

  redirect(`/${locale}/services/${serviceId}`);
}
