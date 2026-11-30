import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import type { Service } from "@/domain/entities/service";
import type { Locale } from "@/i18n/config";
import { Badge } from "@/presentation/components/ui/badge";
import { buttonClasses } from "@/presentation/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/presentation/components/ui/card";

import {
  formatServiceDate,
  formatServicePrice,
  localizedServiceName,
} from "../lib/format";
import { buildServiceEditHref } from "../lib/hrefs";
import { serviceStatusBadgeVariant } from "../lib/status";
import { ServiceStatusControl } from "./service-status-control";

export async function ServiceDetails({
  locale,
  service,
  currencyCode,
  timeZone,
}: {
  locale: Locale;
  service: Service;
  currencyCode: string | null;
  timeZone: string;
}) {
  const t = await getTranslations({ locale, namespace: "Services" });
  const name = localizedServiceName(service, locale);
  const price = formatServicePrice(
    service.defaultPriceMinor,
    currencyCode,
    locale,
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
            href={`/${locale}/services`}
          >
            <ArrowLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
            {t("details.back")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {name}
            </h1>
            <Badge variant={serviceStatusBadgeVariant(service.isActive)}>
              {service.isActive ? t("status.active") : t("status.inactive")}
            </Badge>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {t("details.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            className={buttonClasses({ variant: "primary", size: "md" })}
            href={buildServiceEditHref(locale, service.id)}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {t("details.edit")}
          </Link>
          <ServiceStatusControl
            isActive={service.isActive}
            locale={locale}
            serviceId={service.id}
            serviceName={name}
            size="md"
          />
        </div>
      </header>

      {!service.isActive ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t("details.inactiveBanner")}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>{t("details.priceTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight text-slate-900">
              {price ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {currencyCode
                ? t("details.currencyNote", { currency: currencyCode })
                : t("details.currencyMissing")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("details.statusTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>
              <span className="font-semibold text-slate-800">
                {t("details.currentStatus")}:
              </span>{" "}
              {service.isActive ? t("status.active") : t("status.inactive")}
            </p>
            <p>
              <span className="font-semibold text-slate-800">
                {t("details.createdAt")}:
              </span>{" "}
              {formatServiceDate(service.createdAt, locale, timeZone) ?? "—"}
            </p>
            <p>
              <span className="font-semibold text-slate-800">
                {t("details.updatedAt")}:
              </span>{" "}
              {formatServiceDate(service.updatedAt, locale, timeZone) ?? "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("details.namesTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t("form.nameAr")}
              </p>
              <p className="mt-0.5 font-medium text-slate-800" dir="rtl" lang="ar">
                {service.nameAr}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t("form.nameEn")}
              </p>
              <p className="mt-0.5 font-medium text-slate-800" dir="ltr" lang="en">
                {service.nameEn}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("details.descriptionArTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="whitespace-pre-line text-sm leading-6 text-slate-600"
              dir="rtl"
              lang="ar"
            >
              {service.descriptionAr ?? t("details.noDescription")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("details.descriptionEnTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className="whitespace-pre-line text-sm leading-6 text-slate-600"
              dir="ltr"
              lang="en"
            >
              {service.descriptionEn ?? t("details.noDescription")}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
