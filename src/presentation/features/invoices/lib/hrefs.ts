import type { Locale } from "@/i18n/config";

export function buildInvoicesHref(locale: Locale): string {
  return `/${locale}/invoices`;
}

export function buildNewInvoiceHref(locale: Locale): string {
  return `/${locale}/invoices/new`;
}

export function buildInvoiceHref(locale: Locale, invoiceId: string): string {
  return `/${locale}/invoices/${invoiceId}`;
}

export function buildInvoiceEditHref(
  locale: Locale,
  invoiceId: string,
): string {
  return `/${locale}/invoices/${invoiceId}/edit`;
}

export function buildInvoicePrintHref(
  locale: Locale,
  invoiceId: string,
): string {
  return `/${locale}/invoices/${invoiceId}/print`;
}

export function buildPaymentsHref(locale: Locale): string {
  return `/${locale}/payments`;
}

export function buildInvoicesListHref(
  locale: Locale,
  input: {
    status?: string;
    payment?: string;
    q?: string | null;
    page?: number;
  },
): string {
  const params = new URLSearchParams();

  if (input.status && input.status !== "all") {
    params.set("status", input.status);
  }

  if (input.payment && input.payment !== "all") {
    params.set("payment", input.payment);
  }

  if (input.q) {
    params.set("q", input.q);
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  const query = params.toString();

  return query
    ? `${buildInvoicesHref(locale)}?${query}`
    : buildInvoicesHref(locale);
}

export function buildPaymentsListHref(
  locale: Locale,
  input: { status?: string; q?: string | null; page?: number },
): string {
  const params = new URLSearchParams();

  if (input.status && input.status !== "all") {
    params.set("status", input.status);
  }

  if (input.q) {
    params.set("q", input.q);
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  const query = params.toString();

  return query
    ? `${buildPaymentsHref(locale)}?${query}`
    : buildPaymentsHref(locale);
}
