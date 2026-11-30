import type { DashboardAppointment } from "@/domain/entities/dashboard-appointment";
import type { DashboardInvoice } from "@/domain/entities/dashboard-invoice";
import type { DashboardSummary } from "@/domain/entities/dashboard-summary";
import type { DashboardDataErrorCode } from "@/domain/errors/dashboard-data-error";
import { getClinicDayBounds } from "@/domain/policies/clinic-time";
import { isValidTimeZone } from "@/domain/policies/clinic-settings";
import { isSupportedCurrency } from "@/domain/policies/dashboard";
import type { DashboardRepository } from "@/domain/repositories/dashboard-repository";

import { toDashboardErrorCode } from "../../dashboard-error";
import { err, ok, type Result } from "../../result";

export const DASHBOARD_UPCOMING_LIMIT = 5;
export const DASHBOARD_INVOICE_LIMIT = 5;
/**
 * Safety cap for the current day's schedule. The KPI and the list must show
 * the same day, so this is intentionally much larger than the 5-item lists.
 */
export const DASHBOARD_DAY_LIMIT = 50;

export type DashboardCurrencyIssue = "missing" | "invalid";

export interface DashboardCurrency {
  /** A validated ISO code, or null when nothing safe can be displayed. */
  readonly code: string | null;
  readonly issue: DashboardCurrencyIssue | null;
}

export interface DashboardData {
  readonly summary: DashboardSummary;
  readonly todayAppointments: readonly DashboardAppointment[];
  readonly upcomingAppointments: readonly DashboardAppointment[];
  readonly recentInvoices: readonly DashboardInvoice[];
  readonly currency: DashboardCurrency;
  readonly timeZone: string;
}

export interface GetDashboardInput {
  /** Clinic setting. Validated before the RPC is ever called. */
  readonly timeZone: string | null;
  /** Clinic setting. Validated before any amount is formatted. */
  readonly currencyCode: string | null;
}

/**
 * Loads the whole dashboard from the authoritative RPC plus three bounded
 * reads. The clinic timezone is validated first, so a missing or invalid
 * timezone never reaches `get_dashboard_summary()` and UTC is never guessed.
 */
export class GetDashboardUseCase {
  constructor(private readonly repository: DashboardRepository) {}

  async execute(
    input: GetDashboardInput,
  ): Promise<Result<DashboardData, DashboardDataErrorCode>> {
    const timeZone = input.timeZone?.trim() ?? "";

    if (!timeZone || !isValidTimeZone(timeZone)) {
      return err("timezone_required");
    }

    try {
      // The RPC is authoritative and also returns the instant it calculated
      // with. Using `as_of` for the list boundaries keeps the KPI count and
      // the rendered day list on exactly the same clinic day.
      const summary = await this.repository.getSummary();
      const reference = new Date(summary.asOf);
      const day = getClinicDayBounds(reference, timeZone);

      const [todayRows, upcomingRows, invoiceRows] = await Promise.all([
        this.repository.listDayAppointments(
          day.start.toISOString(),
          day.end.toISOString(),
          DASHBOARD_DAY_LIMIT,
        ),
        this.repository.listUpcomingAppointments(
          reference.toISOString(),
          DASHBOARD_UPCOMING_LIMIT,
        ),
        this.repository.listRecentInvoices(DASHBOARD_INVOICE_LIMIT),
      ]);

      const patientIds = collectPatientIds(
        todayRows,
        upcomingRows,
        invoiceRows,
      );
      const patients = patientIds.length
        ? await this.repository.findPatientsByIds(patientIds)
        : [];
      const patientById = new Map(
        patients.map((patient) => [patient.id, patient]),
      );

      return ok({
        summary,
        todayAppointments: todayRows.map((appointment) => ({
          ...appointment,
          patientName:
            patientById.get(appointment.patientId)?.fullName ?? null,
          patientPhone:
            patientById.get(appointment.patientId)?.phone ?? null,
        })),
        upcomingAppointments: upcomingRows.map((appointment) => ({
          ...appointment,
          patientName:
            patientById.get(appointment.patientId)?.fullName ?? null,
          patientPhone:
            patientById.get(appointment.patientId)?.phone ?? null,
        })),
        recentInvoices: invoiceRows.map((invoice) => ({
          ...invoice,
          patientName: invoice.patientId
            ? (patientById.get(invoice.patientId)?.fullName ?? null)
            : null,
        })),
        currency: resolveCurrency(input.currencyCode),
        timeZone,
      });
    } catch (error) {
      return err(toDashboardErrorCode(error));
    }
  }
}

function resolveCurrency(value: string | null): DashboardCurrency {
  const normalized = value?.trim().toUpperCase() ?? "";

  if (!normalized) {
    return { code: null, issue: "missing" };
  }

  if (!isSupportedCurrency(normalized)) {
    return { code: null, issue: "invalid" };
  }

  return { code: normalized, issue: null };
}

function collectPatientIds(
  appointments: readonly DashboardAppointment[],
  upcoming: readonly DashboardAppointment[],
  invoices: readonly DashboardInvoice[],
): string[] {
  const ids = new Set<string>();

  for (const appointment of appointments) {
    if (appointment.patientId) {
      ids.add(appointment.patientId);
    }
  }

  for (const appointment of upcoming) {
    if (appointment.patientId) {
      ids.add(appointment.patientId);
    }
  }

  for (const invoice of invoices) {
    if (invoice.patientId) {
      ids.add(invoice.patientId);
    }
  }

  return [...ids];
}
