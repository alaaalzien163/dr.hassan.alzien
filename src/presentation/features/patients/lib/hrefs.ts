import type { PatientStatus } from "@/domain/entities/patient";
import type { Locale } from "@/i18n/config";

export function buildPatientsHref(
  locale: Locale,
  input: {
    search?: string | null;
    status?: PatientStatus;
    page?: number;
  },
): string {
  const params = new URLSearchParams();

  if (input.search) {
    params.set("q", input.search);
  }

  if (input.status === "archived") {
    params.set("status", "archived");
  }

  if (input.page && input.page > 1) {
    params.set("page", String(input.page));
  }

  const query = params.toString();

  return `/${locale}/patients${query ? `?${query}` : ""}`;
}
