import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { AppointmentStatus } from "@/domain/entities/appointment";
import { APPOINTMENT_STATUSES } from "@/domain/entities/appointment";
import type { Locale } from "@/i18n/config";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Select } from "@/presentation/components/ui/select";

import { buildAppointmentsHref } from "../lib/hrefs";

export async function AppointmentsFilters({
  locale,
  from,
  to,
  status,
  search,
}: {
  locale: Locale;
  from: string | null;
  to: string | null;
  status: AppointmentStatus | null;
  search: string | null;
}) {
  const t = await getTranslations({ locale, namespace: "Appointments" });

  return (
    <form
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
      method="get"
    >
      <input name="view" type="hidden" value="list" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5 xl:items-end">
        <Field id="appointments-filter-from" label={t("list.filters.from")}>
          <Input
            defaultValue={from ?? ""}
            id="appointments-filter-from"
            name="from"
            type="date"
          />
        </Field>
        <Field id="appointments-filter-to" label={t("list.filters.to")}>
          <Input
            defaultValue={to ?? ""}
            id="appointments-filter-to"
            name="to"
            type="date"
          />
        </Field>
        <Field id="appointments-filter-status" label={t("list.filters.status")}>
          <Select
            defaultValue={status ?? ""}
            id="appointments-filter-status"
            name="status"
          >
            <option value="">{t("list.filters.statusAll")}</option>
            {APPOINTMENT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {t(`status.${option}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="appointments-filter-search" label={t("list.filters.searchLabel")}>
          <Input
            defaultValue={search ?? ""}
            id="appointments-filter-search"
            name="q"
            placeholder={t("list.filters.searchPlaceholder")}
            type="search"
          />
        </Field>
        <div className="flex items-center gap-2">
          <Button className="flex-1" type="submit">
            {t("list.filters.apply")}
          </Button>
          <Link
            className="inline-flex h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            href={buildAppointmentsHref(locale, { view: "list" })}
          >
            {t("list.filters.clear")}
          </Link>
        </div>
      </div>
    </form>
  );
}
