import type { SupabaseClient } from "@supabase/supabase-js";

import type { DashboardAppointment } from "@/domain/entities/dashboard-appointment";
import type { DashboardInvoice } from "@/domain/entities/dashboard-invoice";
import type { DashboardPatient } from "@/domain/entities/dashboard-patient";
import type { DashboardSummary } from "@/domain/entities/dashboard-summary";
import type { DashboardRepository } from "@/domain/repositories/dashboard-repository";

import type { Database } from "@/types/database";

import { toDashboardDataError } from "./supabase-dashboard-error";
import {
  toDashboardAppointment,
  toDashboardInvoice,
  toDashboardPatient,
  toDashboardSummary,
} from "./supabase-dashboard-mappers";

export class SupabaseDashboardRepository implements DashboardRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async getSummary(): Promise<DashboardSummary> {
    const { data, error } = await this.client.rpc("get_dashboard_summary");

    if (error) {
      throw toDashboardDataError(error, "dashboard-summary");
    }

    return toDashboardSummary(data);
  }

  async listDayAppointments(
    startIso: string,
    endIso: string,
    limit: number,
  ): Promise<DashboardAppointment[]> {
    const { data, error } = await this.client
      .from("appointments")
      .select("id, patient_id, start_at, end_at, status, reason")
      .gte("start_at", startIso)
      .lt("start_at", endIso)
      .neq("status", "cancelled")
      .order("start_at", { ascending: true })
      .limit(limit);

    if (error) {
      throw toDashboardDataError(error, "dashboard-day-appointments");
    }

    return (data ?? []).map(toDashboardAppointment);
  }

  async listUpcomingAppointments(
    fromIso: string,
    limit: number,
  ): Promise<DashboardAppointment[]> {
    const { data, error } = await this.client
      .from("appointments")
      .select("id, patient_id, start_at, end_at, status, reason")
      .gte("start_at", fromIso)
      .in("status", ["scheduled", "confirmed"])
      .order("start_at", { ascending: true })
      .limit(limit);

    if (error) {
      throw toDashboardDataError(error, "dashboard-upcoming-appointments");
    }

    return (data ?? []).map(toDashboardAppointment);
  }

  async listRecentInvoices(limit: number): Promise<DashboardInvoice[]> {
    const { data, error } = await this.client
      .from("invoice_balances")
      .select(
        "id, invoice_number, patient_id, issue_date, total_amount, remaining_balance, currency_code, invoice_status, payment_status",
      )
      .order("issue_date", { ascending: false })
      .order("invoice_number", { ascending: false, nullsFirst: false })
      .limit(limit);

    if (error) {
      throw toDashboardDataError(error, "dashboard-recent-invoices");
    }

    return (data ?? []).map(toDashboardInvoice);
  }

  async findPatientsByIds(
    ids: readonly string[],
  ): Promise<DashboardPatient[]> {
    if (ids.length === 0) {
      return [];
    }

    const { data, error } = await this.client
      .from("patients")
      .select("id, full_name, phone")
      .in("id", [...ids]);

    if (error) {
      throw toDashboardDataError(error, "dashboard-patients");
    }

    return (data ?? []).map(toDashboardPatient);
  }
}
