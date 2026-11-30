/**
 * Cash payment domain model.
 *
 * `payment_method` is constrained to `cash` by the verified schema, and the
 * cash RPC never accepts a method, so there is no other method in this module.
 */

export const PAYMENT_STATUSES = ["posted", "reversed"] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** `all` is a filter value only. */
export type PaymentStatusFilter = "all" | PaymentStatus;

export interface Payment {
  readonly id: string;
  readonly invoiceId: string;
  readonly amountMinor: number;
  readonly status: PaymentStatus;
  readonly paymentDate: string;
  readonly notes: string | null;
  readonly reversedAt: string | null;
  readonly reversalReason: string | null;
  readonly createdAt: string;
}

export interface PaymentListItem {
  readonly id: string;
  readonly invoiceId: string;
  readonly invoiceNumber: string | null;
  readonly invoiceStatus: string;
  readonly patientId: string | null;
  readonly patientName: string | null;
  readonly amountMinor: number;
  readonly status: PaymentStatus;
  readonly paymentDate: string;
  readonly notes: string | null;
  readonly reversedAt: string | null;
  readonly reversalReason: string | null;
  readonly currencyCode: string | null;
}

export interface PaymentListQuery {
  readonly status: PaymentStatusFilter;
  readonly search: string | null;
  readonly page: number;
  readonly pageSize: number;
}

export interface PaymentListResult {
  readonly items: readonly PaymentListItem[];
  readonly total: number;
}

export interface RecordCashPaymentInput {
  readonly invoiceId: string;
  readonly amountMinor: number;
  readonly notes: string | null;
}

export interface ReversePaymentInput {
  readonly paymentId: string;
  readonly reason: string;
}
