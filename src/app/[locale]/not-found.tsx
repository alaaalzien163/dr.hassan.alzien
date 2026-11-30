import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import {
  defaultLocale,
  isLocale,
  localizePath,
  type Locale,
} from "@/i18n/config";
import { buttonClasses } from "@/presentation/components/ui/button";

export default async function NotFoundPage() {
  const requestLocale = await getLocale();
  const locale: Locale = isLocale(requestLocale)
    ? requestLocale
    : defaultLocale;
  const t = await getTranslations({ locale, namespace: "NotFound" });

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-soft">
        <p className="text-6xl font-bold tracking-tight text-brand-700">404</p>
        <h1 className="mt-4 text-xl font-bold text-slate-900">{t("title")}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {t("description")}
        </p>
        <Link
          className={buttonClasses({ className: "mt-6 w-full" })}
          href={localizePath(locale, "/dashboard")}
        >
          {t("action")}
          <ArrowRight aria-hidden="true" className="size-4 rtl:rotate-180" />
        </Link>
      </div>
    </main>
  );
}
