/**
 * Minimal patient projection used to label dashboard rows. Only the two
 * verified, non-sensitive columns are selected.
 */
export interface DashboardPatient {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string | null;
}
