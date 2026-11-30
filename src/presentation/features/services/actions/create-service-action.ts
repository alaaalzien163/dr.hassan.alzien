"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { CreateServiceUseCase } from "@/application/use-cases/services/create-service.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createServiceServices } from "@/presentation/server/services";

import {
  readServiceFormValues,
  resolveServiceActionLocale,
} from "./action-context";
import { toServiceErrorCode } from "./error-mapping";
import type { ServiceActionState } from "./service-action-types";

export async function createServiceAction(
  _previousState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const locale = await resolveServiceActionLocale(formData);

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  let serviceId: string;

  try {
    const services = await createServiceServices();
    const result = await new CreateServiceUseCase(services.services).execute(
      readServiceFormValues(formData),
    );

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

    serviceId = result.value.id;
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/services`);
  revalidatePath(`/${locale}/services/${serviceId}`);

  redirect(`/${locale}/services/${serviceId}`);
}
