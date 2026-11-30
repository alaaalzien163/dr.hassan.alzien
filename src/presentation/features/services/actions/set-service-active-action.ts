"use server";

import { revalidatePath } from "next/cache";

import { toServicePageErrorCode } from "@/application/service-error";
import { SetServiceActiveUseCase } from "@/application/use-cases/services/set-service-active.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { createServiceServices } from "@/presentation/server/services";

import { readFormString, resolveServiceActionLocale } from "./action-context";
import type { ServiceActionState } from "./service-action-types";

/**
 * Deactivation replaces deletion: `authenticated` has no DELETE grant on
 * `services`, and existing invoice items keep a snapshot of the name and price.
 */
export async function setServiceActiveAction(
  _previousState: ServiceActionState,
  formData: FormData,
): Promise<ServiceActionState> {
  const locale = await resolveServiceActionLocale(formData);
  const serviceId = readFormString(formData, "serviceId");
  const isActive = readFormString(formData, "isActive") === "true";

  if (!readSupabaseEnv()) {
    return { status: "error", errorCode: "configuration" };
  }

  try {
    const services = await createServiceServices();
    const result = await new SetServiceActiveUseCase(
      services.services,
    ).execute({ serviceId, isActive });

    if (!result.ok) {
      return {
        status: "error",
        errorCode: toServicePageErrorCode(result.error),
      };
    }
  } catch {
    return { status: "error", errorCode: "unexpected" };
  }

  revalidatePath(`/${locale}/services`);
  revalidatePath(`/${locale}/services/${serviceId}`);

  return { status: isActive ? "activated" : "deactivated" };
}
