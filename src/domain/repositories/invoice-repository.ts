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

/**
 * Billing read/write contract.
 *
 * Reads use RLS-protected tables and the `security_invoker` balance view.
 * Writes are only the verified invoice RPCs; this interface deliberately has no
 * insert/update/delete method for `invoices` or `invoice_items`.
 */
export interface InvoiceRepository {
  list(query: InvoiceListQuery): Promise<InvoiceListResult>;
  findById(id: string): Promise<Invoice | null>;
  findBalance(id: string): Promise<InvoiceBalance | null>;
  listItems(invoiceId: string): Promise<InvoiceItem[]>;
  /** Invoice detail bundle; `null` when the invoice does not exist. */
  findDetail(id: string): Promise<InvoiceDetail | null>;
  listActiveServiceOptions(): Promise<InvoiceServiceOption[]>;
  listPatientAppointmentOptions(
    patientId: string,
  ): Promise<InvoiceAppointmentOption[]>;

  createDraft(input: CreateDraftInvoiceInput): Promise<string>;
  updateDraft(input: UpdateDraftInvoiceInput): Promise<string>;
  addItem(input: AddInvoiceItemInput): Promise<string>;
  updateItem(input: UpdateInvoiceItemInput): Promise<string>;
  removeItem(itemId: string): Promise<string>;
  setDiscount(input: SetInvoiceDiscountInput): Promise<string>;
  /** Returns the database-generated invoice number. */
  issue(input: IssueInvoiceInput): Promise<string>;
  void(input: VoidInvoiceInput): Promise<string>;
}
