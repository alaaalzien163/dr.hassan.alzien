/**
 * Authoritative dashboard metrics returned by `public.get_dashboard_summary()`.
 *
 * Every value is computed in PostgreSQL using the clinic timezone. The
 * application only validates, formats, and displays these values; it never
 * recalculates totals in JavaScript.
 */
export interface DashboardSummary {
  readonly todayAppointments: number;
  readonly completedAppointmentsToday: number;
  readonly upcomingAppointments: number;
  readonly activePatients: number;
  readonly revenueToday: number;
  readonly revenueThisMonth: number;
  readonly outstandingBalance: number;
  /** Null until the clinic configures a currency. */
  readonly currencyCode: string | null;
  readonly timeZone: string;
  /** ISO timestamp of when PostgreSQL calculated the summary. */
  readonly asOf: string;
}
