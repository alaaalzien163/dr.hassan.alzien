import { Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { PatientListItem } from "@/domain/entities/patient";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";

import {
  formatTimestamp,
  genderTranslationKey,
} from "../lib/format";
import { PatientArchiveButton } from "./patient-archive-button";
import { PatientAvatar } from "./patient-avatar";

export async function PatientsTable({
  locale,
  items,
  photoUrls,
}: {
  locale: Locale;
  items: readonly PatientListItem[];
  photoUrls: ReadonlyMap<string, string>;
}) {
  const t = await getTranslations({ locale, namespace: "Patients" });

  function statusBadge(item: PatientListItem) {
    const archived = Boolean(item.archivedAt);

    return (
      <Badge variant={archived ? "neutral" : "success"}>
        {archived ? t("status.archived") : t("status.active")}
      </Badge>
    );
  }

  function rowActions(item: PatientListItem) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Link
          className={buttonClasses({ variant: "secondary", size: "sm" })}
          href={`/${locale}/patients/${item.id}`}
        >
          <Eye aria-hidden="true" className="size-4" />
          {t("table.view")}
        </Link>
        <Link
          className={buttonClasses({ variant: "ghost", size: "sm" })}
          href={`/${locale}/patients/${item.id}/edit`}
        >
          <Pencil aria-hidden="true" className="size-4" />
          {t("table.edit")}
        </Link>
        <PatientArchiveButton
          locale={locale}
          mode={item.archivedAt ? "restore" : "archive"}
          patientId={item.id}
          patientName={item.fullName}
        />
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-soft md:block">
        <table className="w-full min-w-[860px] border-collapse text-start">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.patient")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.contact")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.gender")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.createdAt")}
              </th>
              <th className="px-4 py-3 text-start" scope="col">
                {t("table.status")}
              </th>
              <th className="px-4 py-3 text-end" scope="col">
                {t("table.actions")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr className="align-middle" key={item.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <PatientAvatar
                      alt={t("details.photoAlt", { name: item.fullName })}
                      fullName={item.fullName}
                      photoUrl={photoUrls.get(item.photoPath ?? "") ?? null}
                      size="sm"
                    />
                    <Link
                      className="min-w-0 font-semibold text-slate-900 hover:text-brand-700"
                      href={`/${locale}/patients/${item.id}`}
                    >
                      {item.fullName}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">
                  <p className="font-medium text-slate-800" dir="auto">
                    {item.phone}
                  </p>
                  {item.email ? (
                    <p className="mt-0.5 max-w-[220px] truncate" dir="ltr">
                      {item.email}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">
                  {t(`gender.${genderTranslationKey(item.gender)}`)}
                </td>
                <td className="px-4 py-3 text-sm text-slate-600">
                  {formatTimestamp(item.createdAt, locale, "UTC") ?? "—"}
                </td>
                <td className="px-4 py-3">{statusBadge(item)}</td>
                <td className="px-4 py-3">{rowActions(item)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft"
            key={item.id}
          >
            <div className="flex items-start gap-3">
              <PatientAvatar
                alt={t("details.photoAlt", { name: item.fullName })}
                fullName={item.fullName}
                photoUrl={photoUrls.get(item.photoPath ?? "") ?? null}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    className="min-w-0 font-semibold text-slate-900 hover:text-brand-700"
                    href={`/${locale}/patients/${item.id}`}
                  >
                    {item.fullName}
                  </Link>
                  {statusBadge(item)}
                </div>
                <p className="mt-1 text-sm text-slate-600" dir="auto">
                  {item.phone}
                </p>
                {item.email ? (
                  <p className="mt-0.5 truncate text-sm text-slate-500" dir="ltr">
                    {item.email}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-400">
                  {t(`gender.${genderTranslationKey(item.gender)}`)} ·{" "}
                  {formatTimestamp(item.createdAt, locale, "UTC") ?? "—"}
                </p>
              </div>
            </div>
            <div className="mt-3 border-t border-slate-100 pt-3">
              {rowActions(item)}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
