import type { ServiceFieldErrors } from "@/application/validation/service";
import type { ServiceDataErrorCode } from "@/domain/errors/service-error";

export type ServiceErrorCode =
  | ServiceDataErrorCode
  | "configuration"
  | "validation";

export type ServiceActionState =
  | { status: "idle" }
  | {
      status: "error";
      errorCode: ServiceErrorCode;
      fieldErrors?: ServiceFieldErrors;
    }
  | { status: "activated" }
  | { status: "deactivated" };

export const initialServiceActionState: ServiceActionState = {
  status: "idle",
};
