export type InvoiceStatus = "draft" | "issued" | "void";

/**
 * `invoice_balances.payment_status` is derived by the view itself.
 * Draft and void invoices carry their own status instead of a payment state.
 */
export type InvoicePaymentStatus =
  | "draft"
  | "void"
  | "paid"
  | "overdue"
  | "partially_paid"
  | "unpaid";

export interface DashboardInvoice {
  readonly id: string;
  readonly invoiceNumber: string | null;
  readonly patientId: string | null;
  readonly patientName: string | null;
  readonly issueDate: string;
  readonly totalAmount: number;
  readonly remainingBalance: number;
  readonly currencyCode: string | null;
  readonly status: InvoiceStatus;
  readonly paymentStatus: InvoicePaymentStatus | null;
}
