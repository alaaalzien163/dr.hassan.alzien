import type {
  Invoice,
  InvoiceAppointmentOption,
  InvoiceBalance,
  InvoiceItem,
  InvoiceListItem,
  InvoicePatientOption,
  InvoiceServiceOption,
} from "@/domain/entities/invoice";
import { InvoiceDataError } from "@/domain/errors/invoice-error";
import {
  isInvoicePaymentStatus,
  isInvoiceStatus,
} from "@/domain/policies/invoice";
import { parseDbMoney, parseDbQuantity } from "@/domain/policies/money";

export interface InvoiceRowLike {
  id: string;
  invoice_number: string | null;
  patient_id: string;
  appointment_id: string | null;
  status: string;
  issue_date: string;
  due_date: string | null;
  currency_code: string | null;
  subtotal_amount: number | string;
  discount_amount: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  notes: string | null;
  issued_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItemRowLike {
  id: string;
  invoice_id: string;
  service_id: string | null;
  service_name_ar: string;
  service_name_en: string;
  quantity: number | string;
  unit_price: number | string;
  line_total: number | string | null;
  created_at: string;
}

export interface InvoiceBalanceRowLike {
  id: string | null;
  paid_amount: number | string | null;
  remaining_balance: number | string | null;
  payment_status: string | null;
}

export interface InvoiceListRowLike {
  id: string | null;
  invoice_number: string | null;
  patient_id: string | null;
  invoice_status: string | null;
  issue_date: string | null;
  due_date: string | null;
  currency_code: string | null;
  total_amount: number | string | null;
  paid_amount: number | string | null;
  remaining_balance: number | string | null;
  payment_status: string | null;
}

export interface InvoiceServiceOptionRowLike {
  id: string;
  name_ar: string;
  name_en: string;
  default_price: number | string;
}

export interface InvoiceAppointmentOptionRowLike {
  id: string;
  start_at: string;
  end_at: string;
  status: string;
  reason: string | null;
}

function requireMoney(value: number | string | null): number {
  const parsed = parseDbMoney(value);

  if (parsed === null) {
    throw new InvoiceDataError("unexpected");
  }

  return parsed;
}

function requireQuantity(value: number | string | null): number {
  const parsed = parseDbQuantity(value);

  if (parsed === null) {
    throw new InvoiceDataError("unexpected");
  }

  return parsed;
}

export function toInvoice(row: InvoiceRowLike): Invoice {
  if (!isInvoiceStatus(row.status)) {
    throw new InvoiceDataError("unexpected");
  }

  const taxRate = Number(row.tax_rate);

  if (!Number.isFinite(taxRate) || taxRate < 0) {
    throw new InvoiceDataError("unexpected");
  }

  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    patientId: row.patient_id,
    appointmentId: row.appointment_id,
    status: row.status,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    currencyCode: row.currency_code,
    subtotalMinor: requireMoney(row.subtotal_amount),
    discountMinor: requireMoney(row.discount_amount),
    taxRatePercent: taxRate,
    taxAmountMinor: requireMoney(row.tax_amount),
    totalMinor: requireMoney(row.total_amount),
    notes: row.notes,
    issuedAt: row.issued_at,
    voidedAt: row.voided_at,
    voidReason: row.void_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toInvoiceItem(row: InvoiceItemRowLike): InvoiceItem {
  return {
    id: row.id,
    invoiceId: row.invoice_id,
    serviceId: row.service_id,
    nameAr: row.service_name_ar,
    nameEn: row.service_name_en,
    quantityHundredths: requireQuantity(row.quantity),
    unitPriceMinor: requireMoney(row.unit_price),
    lineTotalMinor: requireMoney(row.line_total),
    createdAt: row.created_at,
  };
}

export function toInvoiceBalance(row: InvoiceBalanceRowLike): InvoiceBalance {
  if (!isInvoicePaymentStatus(row.payment_status)) {
    throw new InvoiceDataError("unexpected");
  }

  return {
    invoiceId: row.id ?? "",
    paidMinor: requireMoney(row.paid_amount ?? 0),
    remainingMinor: requireMoney(row.remaining_balance ?? 0),
    paymentStatus: row.payment_status,
  };
}

export function toInvoiceListItem(
  row: InvoiceListRowLike,
  patientName: string | null,
): InvoiceListItem {
  if (
    !row.id ||
    !row.patient_id ||
    !row.issue_date ||
    !isInvoiceStatus(row.invoice_status) ||
    !isInvoicePaymentStatus(row.payment_status)
  ) {
    throw new InvoiceDataError("unexpected");
  }

  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    patientId: row.patient_id,
    patientName,
    status: row.invoice_status,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    currencyCode: row.currency_code,
    totalMinor: requireMoney(row.total_amount),
    paidMinor: requireMoney(row.paid_amount ?? 0),
    remainingMinor: requireMoney(row.remaining_balance ?? 0),
    paymentStatus: row.payment_status,
  };
}

export function toInvoiceServiceOption(
  row: InvoiceServiceOptionRowLike,
): InvoiceServiceOption {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    defaultPriceMinor: requireMoney(row.default_price),
  };
}

export function toInvoiceAppointmentOption(
  row: InvoiceAppointmentOptionRowLike,
): InvoiceAppointmentOption {
  return {
    id: row.id,
    startAt: row.start_at,
    endAt: row.end_at,
    status: row.status,
    reason: row.reason,
  };
}

export function toInvoicePatientOption(row: {
  id: string;
  full_name: string;
  phone: string;
}): InvoicePatientOption {
  return { id: row.id, fullName: row.full_name, phone: row.phone };
}
