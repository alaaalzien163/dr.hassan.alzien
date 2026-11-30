import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Payment,
  PaymentListQuery,
  PaymentListResult,
  RecordCashPaymentInput,
  ReversePaymentInput,
} from "@/domain/entities/payment";
import { InvoiceDataError } from "@/domain/errors/invoice-error";
import { sanitizeInvoiceSearch } from "@/domain/policies/invoice";
import { formatMoneyInput } from "@/domain/policies/money";
import type { PaymentRepository } from "@/domain/repositories/payment-repository";

import type { Database } from "@/types/database";

import { toInvoiceDataError } from "../invoices/supabase-invoice-error";
import {
  toPayment,
  toPaymentListItem,
  type PaymentListRowLike,
  type PaymentRowLike,
} from "./supabase-payment-mappers";

const PAYMENT_COLUMNS =
  "id,invoice_id,amount,status,payment_date,notes,reversed_at,reversal_reason,created_at";

const PAYMENT_LIST_COLUMNS = `${PAYMENT_COLUMNS},invoices(invoice_number,status,patient_id,currency_code,patients(full_name))`;

/** Bounded invoice-id search set; payment pages are always paginated. */
const SEARCH_INVOICE_LIMIT = 200;
const SEARCH_PATIENT_LIMIT = 50;

function readRpcResult(data: string | null, context: string): string {
  if (typeof data !== "string" || data.length === 0) {
    console.error(`[${context}] unexpected RPC result`);
    throw new InvoiceDataError("unexpected");
  }

  return data;
}

export class SupabasePaymentRepository implements PaymentRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async list(query: PaymentListQuery): Promise<PaymentListResult> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.client
      .from("payments")
      .select(PAYMENT_LIST_COLUMNS, { count: "exact" });

    if (query.status !== "all") {
      request = request.eq("status", query.status);
    }

    if (query.search) {
      const invoiceIds = await this.matchInvoiceIds(
        sanitizeInvoiceSearch(query.search),
      );

      if (invoiceIds.length === 0) {
        return { items: [], total: 0 };
      }

      request = request.in("invoice_id", invoiceIds);
    }

    const { data, error, count } = await request
      .order("payment_date", { ascending: false })
      .order("id", { ascending: false })
      .range(from, to);

    if (error) {
      throw toInvoiceDataError(error, "payments/list");
    }

    return {
      items: ((data ?? []) as unknown as PaymentListRowLike[]).map(
        toPaymentListItem,
      ),
      total: count ?? 0,
    };
  }

  async findById(id: string): Promise<Payment | null> {
    const { data, error } = await this.client
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toInvoiceDataError(error, "payments/find-by-id");
    }

    return data ? toPayment(data as unknown as PaymentRowLike) : null;
  }

  async listByInvoice(invoiceId: string): Promise<Payment[]> {
    const { data, error } = await this.client
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("invoice_id", invoiceId)
      .order("payment_date", { ascending: false })
      .order("id", { ascending: false });

    if (error) {
      throw toInvoiceDataError(error, "payments/list-by-invoice");
    }

    return ((data ?? []) as unknown as PaymentRowLike[]).map(toPayment);
  }

  async recordCash(input: RecordCashPaymentInput): Promise<string> {
    // `p_payment_date` is omitted on purpose so the database stamps `now()`.
    const { data, error } = await this.client.rpc("record_cash_payment", {
      p_invoice_id: input.invoiceId,
      p_amount: formatMoneyInput(input.amountMinor),
      p_notes: input.notes,
    });

    if (error) {
      throw toInvoiceDataError(error, "payments/record-cash", "payment");
    }

    return readRpcResult(data, "payments/record-cash");
  }

  async reverse(input: ReversePaymentInput): Promise<string> {
    const { data, error } = await this.client.rpc("reverse_payment", {
      p_payment_id: input.paymentId,
      p_reason: input.reason,
    });

    if (error) {
      throw toInvoiceDataError(error, "payments/reverse", "reversal");
    }

    return readRpcResult(data, "payments/reverse");
  }

  private async matchInvoiceIds(term: string): Promise<string[]> {
    if (!term) {
      return [];
    }

    let patientIds: string[] = [];

    const patients = await this.client
      .from("patients")
      .select("id")
      .or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`)
      .limit(SEARCH_PATIENT_LIMIT);

    if (patients.error) {
      throw toInvoiceDataError(patients.error, "payments/search-patients");
    }

    patientIds = (patients.data ?? []).map((row) => row.id);

    const filters = [`invoice_number.ilike.%${term}%`];

    if (patientIds.length > 0) {
      filters.push(`patient_id.in.(${patientIds.join(",")})`);
    }

    const { data, error } = await this.client
      .from("invoices")
      .select("id")
      .or(filters.join(","))
      .limit(SEARCH_INVOICE_LIMIT);

    if (error) {
      throw toInvoiceDataError(error, "payments/search-invoices");
    }

    return (data ?? []).map((row) => row.id);
  }
}
