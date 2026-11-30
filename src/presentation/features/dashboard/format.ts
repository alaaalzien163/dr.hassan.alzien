import type { BadgeVariant } from "@/presentation/components/ui/badge";
import type { AppointmentStatus } from "@/domain/entities/dashboard-appointment";
import type {
  InvoicePaymentStatus,
  InvoiceStatus,
} from "@/domain/entities/dashboard-invoice";
import { isSupportedCurrency } from "@/domain/policies/dashboard";
import type { Locale } from "@/i18n/config";

const countFormatters = new Map<string, Intl.NumberFormat>();

function getCountFormatter(locale: Locale): Intl.NumberFormat {
  let formatter = countFormatters.get(locale);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    });
    countFormatters.set(locale, formatter);
  }

  return formatter;
}

export function formatCount(value: number, locale: Locale): string {
  return getCountFormatter(locale).format(value);
}

/**
 * Formats money only when the currency code is known to Intl. Returning null
 * lets the UI show a neutral placeholder instead of inventing a symbol.
 */
export function formatAmount(
  value: number,
  currencyCode: string,
  locale: Locale,
): string | null {
  if (!isSupportedCurrency(currencyCode)) {
    return null;
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return null;
  }
}

export function formatClinicTime(
  iso: string,
  locale: Locale,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatClinicDateTime(
  iso: string,
  locale: Locale,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function formatClinicDate(
  iso: string,
  locale: Locale,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    dateStyle: "medium",
  }).format(new Date(iso));
}

/**
 * Invoice issue dates are calendar dates, not instants. They are formatted in
 * UTC so the day never shifts because of the server timezone.
 */
export function formatCalendarDate(isoDate: string, locale: Locale): string {
  const [year, month, day] = isoDate.split("-").map(Number);

  if (!year || !month || !day) {
    return isoDate;
  }

  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    dateStyle: "medium",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function appointmentStatusVariant(
  status: AppointmentStatus,
): BadgeVariant {
  switch (status) {
    case "confirmed":
      return "brand";
    case "completed":
      return "success";
    case "cancelled":
    case "no_show":
      return "warning";
    default:
      return "neutral";
  }
}

export function invoiceStatusVariant(status: InvoiceStatus): BadgeVariant {
  switch (status) {
    case "issued":
      return "brand";
    case "void":
      return "warning";
    default:
      return "neutral";
  }
}

export function paymentStatusVariant(
  status: InvoicePaymentStatus,
): BadgeVariant {
  switch (status) {
    case "paid":
      return "success";
    case "partially_paid":
      return "brand";
    case "overdue":
      return "warning";
    default:
      return "neutral";
  }
}
