import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AddInvoiceItemInput,
  CreateDraftInvoiceInput,
  Invoice,
  InvoiceAppointmentOption,
  InvoiceBalance,
  InvoiceDetail,
  InvoiceItem,
  InvoiceListQuery,
  InvoiceListResult,
  InvoiceServiceOption,
  IssueInvoiceInput,
  SetInvoiceDiscountInput,
  UpdateDraftInvoiceInput,
  UpdateInvoiceItemInput,
  VoidInvoiceInput,
} from "@/domain/entities/invoice";
import { InvoiceDataError } from "@/domain/errors/invoice-error";
import {
  INVOICE_APPOINTMENT_OPTIONS_LIMIT,
  INVOICE_SERVICE_OPTIONS_LIMIT,
  sanitizeInvoiceSearch,
} from "@/domain/policies/invoice";
import {
  formatMoneyInput,
  formatQuantityInput,
} from "@/domain/policies/money";
import type { InvoiceRepository } from "@/domain/repositories/invoice-repository";

import type { Database } from "@/types/database";

import { toInvoiceDataError } from "./supabase-invoice-error";
import {
  toInvoice,
  toInvoiceAppointmentOption,
  toInvoiceBalance,
  toInvoiceItem,
  toInvoiceListItem,
  toInvoicePatientOption,
  toInvoiceServiceOption,
  type InvoiceAppointmentOptionRowLike,
  type InvoiceBalanceRowLike,
  type InvoiceItemRowLike,
  type InvoiceListRowLike,
  type InvoiceRowLike,
  type InvoiceServiceOptionRowLike,
} from "./supabase-invoice-mappers";

const INVOICE_COLUMNS =
  "id,invoice_number,patient_id,appointment_id,status,issue_date,due_date,currency_code,subtotal_amount,discount_amount,tax_rate,tax_amount,total_amount,notes,issued_at,voided_at,void_reason,created_at,updated_at";

const ITEM_COLUMNS =
  "id,invoice_id,service_id,service_name_ar,service_name_en,quantity,unit_price,line_total,created_at";

const BALANCE_COLUMNS = "id,paid_amount,remaining_balance,payment_status";

const LIST_COLUMNS =
  "id,invoice_number,patient_id,invoice_status,issue_date,due_date,currency_code,total_amount,paid_amount,remaining_balance,payment_status";

/** Maximum patients matched by a name/phone search before the invoice query. */
const PATIENT_SEARCH_LIMIT = 50;

function readRpcResult(data: string | null, context: string): string {
  if (typeof data !== "string" || data.length === 0) {
    console.error(`[${context}] unexpected RPC result`);
    throw new InvoiceDataError("unexpected");
  }

  return data;
}

export class SupabaseInvoiceRepository implements InvoiceRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async list(query: InvoiceListQuery): Promise<InvoiceListResult> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.client
      .from("invoice_balances")
      .select(LIST_COLUMNS, { count: "exact" });

    if (query.status !== "all") {
      request = request.eq("invoice_status", query.status);
    }

    if (query.paymentStatus !== "all") {
      request = request.eq("payment_status", query.paymentStatus);
    }

    if (query.search) {
      const term = sanitizeInvoiceSearch(query.search);
      const patientIds = await this.searchPatientIds(term);
      const filters = [`invoice_number.ilike.%${term}%`];

      if (patientIds.length > 0) {
        filters.push(`patient_id.in.(${patientIds.join(",")})`);
      }

      request = request.or(filters.join(","));
    }

    const { data, error, count } = await request
      .order("issue_date", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) {
      throw toInvoiceDataError(error, "invoices/list");
    }

    const rows = (data ?? []) as unknown as InvoiceListRowLike[];
    const patientIds = [
      ...new Set(
        rows
          .map((row) => row.patient_id)
          .filter((value): value is string => Boolean(value)),
      ),
    ];
    const names = await this.patientNames(patientIds);

    return {
      items: rows.map((row) =>
        toInvoiceListItem(row, row.patient_id ? (names.get(row.patient_id) ?? null) : null),
      ),
      total: count ?? 0,
    };
  }

  async findById(id: string): Promise<Invoice | null> {
    const { data, error } = await this.client
      .from("invoices")
      .select(INVOICE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toInvoiceDataError(error, "invoices/find-by-id");
    }

    return data ? toInvoice((data as unknown as InvoiceRowLike)) : null;
  }

  async findBalance(id: string): Promise<InvoiceBalance | null> {
    const { data, error } = await this.client
      .from("invoice_balances")
      .select(BALANCE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toInvoiceDataError(error, "invoices/find-balance");
    }

    return data
      ? toInvoiceBalance(data as unknown as InvoiceBalanceRowLike)
      : null;
  }

  async listItems(invoiceId: string): Promise<InvoiceItem[]> {
    const { data, error } = await this.client
      .from("invoice_items")
      .select(ITEM_COLUMNS)
      .eq("invoice_id", invoiceId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      throw toInvoiceDataError(error, "invoices/list-items");
    }

    return ((data ?? []) as unknown as InvoiceItemRowLike[]).map(toInvoiceItem);
  }

  async findDetail(id: string): Promise<InvoiceDetail | null> {
    const invoice = await this.findById(id);

    if (!invoice) {
      return null;
    }

    const [items, balance, patient] = await Promise.all([
      this.listItems(id),
      this.findBalance(id),
      this.findPatient(invoice.patientId),
    ]);

    if (!balance) {
      // The balance view depends on the single `clinic_settings` row. A missing
      // row is a configuration failure, not a missing invoice.
      console.error("[invoices/find-detail] balance row missing");
      throw new InvoiceDataError("unexpected");
    }

    return { invoice, items, balance, patient };
  }

  async listActiveServiceOptions(): Promise<InvoiceServiceOption[]> {
    const { data, error } = await this.client
      .from("services")
      .select("id,name_ar,name_en,default_price")
      .eq("is_active", true)
      .order("name_ar", { ascending: true })
      .order("id", { ascending: true })
      .limit(INVOICE_SERVICE_OPTIONS_LIMIT);

    if (error) {
      throw toInvoiceDataError(error, "invoices/service-options");
    }

    return ((data ?? []) as unknown as InvoiceServiceOptionRowLike[]).map(
      toInvoiceServiceOption,
    );
  }

  async listPatientAppointmentOptions(
    patientId: string,
  ): Promise<InvoiceAppointmentOption[]> {
    const { data, error } = await this.client
      .from("appointments")
      .select("id,start_at,end_at,status,reason")
      .eq("patient_id", patientId)
      .order("start_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(INVOICE_APPOINTMENT_OPTIONS_LIMIT);

    if (error) {
      throw toInvoiceDataError(error, "invoices/appointment-options");
    }

    return ((data ?? []) as unknown as InvoiceAppointmentOptionRowLike[]).map(
      toInvoiceAppointmentOption,
    );
  }

  async createDraft(input: CreateDraftInvoiceInput): Promise<string> {
    const { data, error } = await this.client.rpc("create_draft_invoice", {
      p_patient_id: input.patientId,
      p_appointment_id: input.appointmentId,
      p_due_date: input.dueDate,
      p_notes: input.notes,
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/create-draft", "create");
    }

    return readRpcResult(data, "invoices/create-draft");
  }

  async updateDraft(input: UpdateDraftInvoiceInput): Promise<string> {
    const { data, error } = await this.client.rpc("update_draft_invoice", {
      p_invoice_id: input.invoiceId,
      p_due_date: input.dueDate,
      p_notes: input.notes,
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/update-draft", "update");
    }

    return readRpcResult(data, "invoices/update-draft");
  }

  async addItem(input: AddInvoiceItemInput): Promise<string> {
    const { data, error } = await this.client.rpc("add_invoice_item", {
      p_invoice_id: input.invoiceId,
      p_service_id: input.serviceId,
      p_quantity: formatQuantityInput(input.quantityHundredths),
      p_unit_price:
        input.unitPriceMinor === null
          ? null
          : formatMoneyInput(input.unitPriceMinor),
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/add-item", "item");
    }

    return readRpcResult(data, "invoices/add-item");
  }

  async updateItem(input: UpdateInvoiceItemInput): Promise<string> {
    const { data, error } = await this.client.rpc("update_invoice_item", {
      p_item_id: input.itemId,
      p_quantity: formatQuantityInput(input.quantityHundredths),
      p_unit_price: formatMoneyInput(input.unitPriceMinor),
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/update-item", "item");
    }

    return readRpcResult(data, "invoices/update-item");
  }

  async removeItem(itemId: string): Promise<string> {
    const { data, error } = await this.client.rpc("remove_invoice_item", {
      p_item_id: itemId,
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/remove-item", "item");
    }

    return readRpcResult(data, "invoices/remove-item");
  }

  async setDiscount(input: SetInvoiceDiscountInput): Promise<string> {
    const { data, error } = await this.client.rpc("set_invoice_discount", {
      p_invoice_id: input.invoiceId,
      p_discount_amount: formatMoneyInput(input.discountMinor),
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/set-discount", "discount");
    }

    return readRpcResult(data, "invoices/set-discount");
  }

  async issue(input: IssueInvoiceInput): Promise<string> {
    const { data, error } = await this.client.rpc("issue_invoice", {
      p_invoice_id: input.invoiceId,
      p_due_date: input.dueDate,
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/issue", "issue");
    }

    return readRpcResult(data, "invoices/issue");
  }

  async void(input: VoidInvoiceInput): Promise<string> {
    const { data, error } = await this.client.rpc("void_invoice", {
      p_invoice_id: input.invoiceId,
      p_reason: input.reason,
    });

    if (error) {
      throw toInvoiceDataError(error, "invoices/void", "void");
    }

    return readRpcResult(data, "invoices/void");
  }

  private async findPatient(
    patientId: string,
  ): Promise<InvoiceDetail["patient"]> {
    const { data, error } = await this.client
      .from("patients")
      .select("id,full_name,phone")
      .eq("id", patientId)
      .maybeSingle();

    if (error) {
      throw toInvoiceDataError(error, "invoices/find-patient");
    }

    return data
      ? toInvoicePatientOption(
          data as unknown as { id: string; full_name: string; phone: string },
        )
      : null;
  }

  private async searchPatientIds(term: string): Promise<string[]> {
    if (!term) {
      return [];
    }

    const { data, error } = await this.client
      .from("patients")
      .select("id")
      .or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`)
      .limit(PATIENT_SEARCH_LIMIT);

    if (error) {
      throw toInvoiceDataError(error, "invoices/search-patients");
    }

    return (data ?? []).map((row) => row.id);
  }

  private async patientNames(ids: readonly string[]): Promise<Map<string, string>> {
    if (ids.length === 0) {
      return new Map();
    }

    const { data, error } = await this.client
      .from("patients")
      .select("id,full_name")
      .in("id", ids);

    if (error) {
      throw toInvoiceDataError(error, "invoices/patient-names");
    }

    return new Map((data ?? []).map((row) => [row.id, row.full_name]));
  }
}
