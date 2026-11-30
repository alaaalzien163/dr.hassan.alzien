import type { ServiceStatusFilter } from "@/domain/entities/service";
import type { Locale } from "@/i18n/config";

export function buildServicesHref(
  locale: Locale,
  input: {
    search?: string | null;
    status?: ServiceStatusFilter;
    page?: number;
  },
): string {
  const params = new URLSearchParams();

  if (input.search) {
    params.set("q", input.search);
  }

  if (input.status === "active" || input.status === "inactive") {
    params.set("status", input.status);
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  const query = params.toString();

  return `/${locale}/services${query ? `?${query}` : ""}`;
}

export function buildServiceDetailsHref(locale: Locale, id: string): string {
  return `/${locale}/services/${id}`;
}

export function buildServiceEditHref(locale: Locale, id: string): string {
  return `/${locale}/services/${id}/edit`;
}
