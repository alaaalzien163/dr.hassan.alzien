import type { DashboardAppointment } from "../entities/dashboard-appointment";
import type { DashboardInvoice } from "../entities/dashboard-invoice";
import type { DashboardPatient } from "../entities/dashboard-patient";
import type { DashboardSummary } from "../entities/dashboard-summary";

export interface DashboardRepository {
  /** Calls the authoritative `get_dashboard_summary()` RPC. */
  getSummary(): Promise<DashboardSummary>;

  /**
   * Appointments whose `start_at` falls inside the given clinic-local day.
   * Cancelled appointments are excluded to match the summary metric.
   */
  listDayAppointments(
    startIso: string,
    endIso: string,
    limit: number,
  ): Promise<DashboardAppointment[]>;

  /** Scheduled/confirmed appointments starting at or after `fromIso`. */
  listUpcomingAppointments(
    fromIso: string,
    limit: number,
  ): Promise<DashboardAppointment[]>;

  /** Latest invoices from the safe `invoice_balances` view. */
  listRecentInvoices(limit: number): Promise<DashboardInvoice[]>;

  /**
   * Reads the labels for the collected patient ids in one query. The dashboard
   * never joins through an unverified relationship.
   */
  findPatientsByIds(ids: readonly string[]): Promise<DashboardPatient[]>;
}
