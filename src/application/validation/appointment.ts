import { z } from "zod";

import type {
  AppointmentStatus,
  AppointmentView,
} from "@/domain/entities/appointment";
import {
  isAppointmentStatus,
  isValidUuid,
  timeToMinutes,
} from "@/domain/policies/appointment";
import { isValidDateOnly, sanitizePatientSearch } from "@/domain/policies/patient";
import { isValidTime } from "@/domain/policies/working-hours";

export const APPOINTMENT_PAGE_SIZE = 10;
export const APPOINTMENT_MAX_PAGE = 10_000;

/** A week of appointments is always far below this bound. */
export const APPOINTMENT_RANGE_LIMIT = 500;

export const APPOINTMENT_STATUS_TARGETS = [
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
] as const;

export type AppointmentField =
  | "patientId"
  | "date"
  | "startTime"
  | "endTime"
  | "reason"
  | "notes";

export type AppointmentFieldError =
  | "required"
  | "too_long"
  | "invalid_date"
  | "invalid_time"
  | "end_before_start";

export type AppointmentFieldErrors = Partial<
  Record<AppointmentField, AppointmentFieldError>
>;

const requiredPatient = z
  .string()
  .trim()
  .min(1, "required")
  .refine(isValidUuid, "required");

const requiredDate = z
  .string()
  .trim()
  .min(1, "required")
  .refine(isValidDateOnly, "invalid_date");

const requiredTime = z
  .string()
  .trim()
  .min(1, "required")
  .refine(isValidTime, "invalid_time");

export const appointmentFormSchema = z
  .object({
    patientId: requiredPatient,
    date: requiredDate,
    startTime: requiredTime,
    endTime: requiredTime,
    reason: z.string().trim().max(200, "too_long"),
    notes: z.string().trim().max(1000, "too_long"),
  })
  .refine(
    (value) => {
      const start = timeToMinutes(value.startTime);
      const end = timeToMinutes(value.endTime);

      return start !== null && end !== null && end > start;
    },
    { message: "end_before_start", path: ["endTime"] },
  );

export type AppointmentFormValues = z.input<typeof appointmentFormSchema>;
export type AppointmentFormData = z.output<typeof appointmentFormSchema>;

export const appointmentIdSchema = z.uuid();

const APPOINTMENT_FIELDS: readonly AppointmentField[] = [
  "patientId",
  "date",
  "startTime",
  "endTime",
  "reason",
  "notes",
];

export function mapAppointmentFieldErrors(
  error: z.ZodError,
): AppointmentFieldErrors {
  const fieldErrors: AppointmentFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (
      typeof field !== "string" ||
      !(APPOINTMENT_FIELDS as readonly string[]).includes(field)
    ) {
      continue;
    }

    const typedField = field as AppointmentField;
    fieldErrors[typedField] ??= issue.message as AppointmentFieldError;
  }

  return fieldErrors;
}

export const appointmentStatusChangeSchema = z.object({
  status: z.enum(APPOINTMENT_STATUS_TARGETS),
  cancellationReason: z.string().trim().max(300, "too_long"),
});

export type AppointmentStatusChangeValues = z.input<
  typeof appointmentStatusChangeSchema
>;

export interface AppointmentListParams {
  readonly view: AppointmentView;
  /** Null means "use the clinic-local current date". */
  readonly date: string | null;
  readonly status: AppointmentStatus | null;
  readonly search: string | null;
  readonly page: number;
  readonly pageSize: number;
  /** Optional list-view range, as calendar dates. */
  readonly from: string | null;
  readonly to: string | null;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return null;
}

function parseView(value: string | null): AppointmentView {
  return value === "week" || value === "list" ? value : "day";
}

export function parseAppointmentListParams(
  input: Record<string, unknown>,
): AppointmentListParams {
  const rawDate = firstString(input.date);
  const rawStatus = firstString(input.status);
  const rawPage = Number.parseInt(firstString(input.page) ?? "1", 10);
  const page = Number.isFinite(rawPage)
    ? Math.min(Math.max(rawPage, 1), APPOINTMENT_MAX_PAGE)
    : 1;
  const rawSearch = firstString(input.q) ?? "";
  const search = sanitizePatientSearch(rawSearch);
  const rawFrom = firstString(input.from);
  const rawTo = firstString(input.to);

  return {
    view: parseView(firstString(input.view)),
    date: rawDate && isValidDateOnly(rawDate) ? rawDate : null,
    status: isAppointmentStatus(rawStatus) ? rawStatus : null,
    search: search.length > 0 ? search : null,
    page,
    pageSize: APPOINTMENT_PAGE_SIZE,
    from: rawFrom && isValidDateOnly(rawFrom) ? rawFrom : null,
    to: rawTo && isValidDateOnly(rawTo) ? rawTo : null,
  };
}
