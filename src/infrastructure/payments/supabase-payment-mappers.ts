import type { Payment, PaymentListItem } from "@/domain/entities/payment";
import { InvoiceDataError } from "@/domain/errors/invoice-error";
import { isPaymentStatus } from "@/domain/policies/invoice";
import { parseDbMoney } from "@/domain/policies/money";

export interface PaymentRowLike {
  id: string;
  invoice_id: string;
  amount: number | string;
  status: string;
  payment_date: string;
  notes: string | null;
  reversed_at: string | null;
  reversal_reason: string | null;
  created_at: string;
}

export interface PaymentListRowLike extends PaymentRowLike {
  invoices: {
    invoice_number: string | null;
    status: string;
    patient_id: string;
    currency_code: string | null;
    patients: { full_name: string } | null;
  } | null;
}

function requireMoney(value: number | string | null): number {
  const parsed = parseDbMoney(value);

  if (parsed === null) {
    throw new InvoiceDataError("unexpected");
  }

  return parsed;
}

export function toPayment(row: PaymentRowLike): Payment {
  if (!isPaymentStatus(row.status)) {
    throw new InvoiceDataError("unexpected");
  }

  return {
    id: row.id,
    invoiceId: row.invoice_id,
    amountMinor: requireMoney(row.amount),
    status: row.status,
    paymentDate: row.payment_date,
    notes: row.notes,
    reversedAt: row.reversed_at,
    reversalReason: row.reversal_reason,
    createdAt: row.created_at,
  };
}

export function toPaymentListItem(row: PaymentListRowLike): PaymentListItem {
  if (!isPaymentStatus(row.status)) {
    throw new InvoiceDataError("unexpected");
  }

  return {
    id: row.id,
    invoiceId: row.invoice_id,
    invoiceNumber: row.invoices?.invoice_number ?? null,
    invoiceStatus: row.invoices?.status ?? "void",
    patientId: row.invoices?.patient_id ?? null,
    patientName: row.invoices?.patients?.full_name ?? null,
    amountMinor: requireMoney(row.amount),
    status: row.status,
    paymentDate: row.payment_date,
    notes: row.notes,
    reversedAt: row.reversed_at,
    reversalReason: row.reversal_reason,
    currencyCode: row.invoices?.currency_code ?? null,
  };
}
