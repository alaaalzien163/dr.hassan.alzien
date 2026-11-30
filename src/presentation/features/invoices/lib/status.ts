import type { BadgeVariant } from "@/presentation/components/ui/badge";
import type {
  InvoicePaymentStatus,
  InvoiceStatus,
} from "@/domain/entities/invoice";
import type { PaymentStatus } from "@/domain/entities/payment";

export function invoiceStatusVariant(status: InvoiceStatus): BadgeVariant {
  switch (status) {
    case "draft":
      return "neutral";
    case "issued":
      return "brand";
    case "void":
      return "danger";
  }
}

export function paymentStatusVariant(
  status: InvoicePaymentStatus,
): BadgeVariant {
  switch (status) {
    case "paid":
      return "success";
    case "partially_paid":
      return "warning";
    case "overdue":
      return "danger";
    case "unpaid":
      return "neutral";
    case "draft":
      return "neutral";
    case "void":
      return "danger";
  }
}

export function transactionStatusVariant(status: PaymentStatus): BadgeVariant {
  return status === "posted" ? "success" : "danger";
}
