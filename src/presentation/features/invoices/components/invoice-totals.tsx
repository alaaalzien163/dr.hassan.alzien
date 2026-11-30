"use client";

import { useTranslations } from "next-intl";

import type { Locale } from "@/i18n/config";

import { formatInvoiceMoney } from "../lib/format";

export function InvoiceTotals({
  locale,
  currencyCode,
  taxEnabled,
  taxRatePercent,
  subtotalMinor,
  discountMinor,
  taxAmountMinor,
  totalMinor,
  paidMinor,
  remainingMinor,
}: {
  locale: Locale;
  currencyCode: string | null;
  taxEnabled: boolean;
  taxRatePercent: number;
  subtotalMinor: number;
  discountMinor: number;
  taxAmountMinor: number;
  totalMinor: number;
  paidMinor?: number;
  remainingMinor?: number;
}) {
  const t = useTranslations("Invoices.detail");
  const money = (value: number) =>
    formatInvoiceMoney(value, locale, currencyCode);
  // A disabled tax setting hides an empty tax line, but a stored non-zero tax
  // amount is still displayed so historical invoices stay accurate.
  const showTax = taxEnabled || taxAmountMinor > 0;

  return (
    <dl className="space-y-2.5 text-sm">
      <div className="flex items-center justify-between gap-4">
        <dt className="text-slate-500">{t("subtotal")}</dt>
        <dd className="font-semibold text-slate-900">
          {money(subtotalMinor)}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-4">
        <dt className="text-slate-500">{t("discount")}</dt>
        <dd className="font-semibold text-slate-900">
          {money(discountMinor)}
        </dd>
      </div>
      {showTax ? (
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-500">
            {taxEnabled ? t("tax") + ` (${taxRatePercent}%)` : t("tax")}
          </dt>
          <dd className="font-semibold text-slate-900">
            {money(taxAmountMinor)}
          </dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-4 border-t border-slate-200 pt-2.5">
        <dt className="font-bold text-slate-900">{t("total")}</dt>
        <dd className="text-base font-bold text-slate-900">
          {money(totalMinor)}
        </dd>
      </div>
      {paidMinor !== undefined ? (
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-500">{t("paid")}</dt>
          <dd className="font-semibold text-emerald-700">{money(paidMinor)}</dd>
        </div>
      ) : null}
      {remainingMinor !== undefined ? (
        <div className="flex items-center justify-between gap-4">
          <dt className="text-slate-500">{t("remaining")}</dt>
          <dd className="font-semibold text-slate-900">
            {money(remainingMinor)}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
