import type {
  Payment,
  PaymentListQuery,
  PaymentListResult,
  RecordCashPaymentInput,
  ReversePaymentInput,
} from "@/domain/entities/payment";

/**
 * Cash payment read/write contract. Writes go through `record_cash_payment`
 * and `reverse_payment` only; the table is never inserted or updated directly.
 */
export interface PaymentRepository {
  list(query: PaymentListQuery): Promise<PaymentListResult>;
  findById(id: string): Promise<Payment | null>;
  listByInvoice(invoiceId: string): Promise<Payment[]>;
  recordCash(input: RecordCashPaymentInput): Promise<string>;
  reverse(input: ReversePaymentInput): Promise<string>;
}
