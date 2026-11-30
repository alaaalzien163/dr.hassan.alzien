import { CalendarCheck, ReceiptText, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import type { Locale } from "@/i18n/config";
import { LogoMark } from "@/presentation/components/brand/logo-mark";
import { LanguageSwitcher } from "@/presentation/components/layout/language-switcher";
import { Card } from "@/presentation/components/ui/card";

export interface AuthPageShellProps {
  locale: Locale;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Shared split-screen layout for every public authentication page, so login,
 * forgot-password, and reset-password stay visually consistent in both
 * directions (RTL/LTR).
 */
export async function AuthPageShell({
  locale,
  title,
  subtitle,
  children,
  footer,
}: AuthPageShellProps) {
  const t = await getTranslations({ locale, namespace: "Auth" });
  const brand = await getTranslations({ locale, namespace: "Brand" });

  const points = [
    { icon: ShieldCheck, label: t("brandPoint1") },
    { icon: CalendarCheck, label: t("brandPoint2") },
    { icon: ReceiptText, label: t("brandPoint3") },
  ];

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="auth-panel-pattern relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="relative flex items-center gap-3">
          <LogoMark className="bg-white/10 ring-1 ring-white/15" />
          <div>
            <p className="text-base font-bold">{brand("name")}</p>
            <p className="text-xs font-medium text-brand-100/80">
              {brand("tagline")}
            </p>
          </div>
        </div>

        <div className="relative max-w-lg py-16">
          <p className="mb-4 text-xs font-bold tracking-[0.18em] text-brand-200 uppercase">
            {brand("role")}
          </p>
          <h1 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            {t("brandHeadline")}
          </h1>
          <p className="mt-5 max-w-md text-base leading-8 text-brand-100/85">
            {t("brandSubtitle")}
          </p>

          <ul className="mt-9 space-y-4">
            {points.map(({ icon: Icon, label }) => (
              <li className="flex items-center gap-3" key={label}>
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/10">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="text-sm font-medium text-brand-50">
                  {label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs font-medium text-brand-200/70">
          {t("brandTrust")}
        </p>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 lg:hidden">
              <LogoMark className="size-9" />
              <span className="text-sm font-bold text-slate-900">
                {brand("name")}
              </span>
            </div>
            <LanguageSwitcher className="ms-auto" locale={locale} />
          </div>

          <Card className="p-7 sm:p-8">
            <div className="mb-7 space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {title}
              </h2>
              <p className="text-sm leading-6 text-slate-500">{subtitle}</p>
            </div>

            {children}
          </Card>

          <div className="mt-5 text-center text-xs leading-6 text-slate-500">
            {footer ?? t("footer")}
          </div>
        </div>
      </section>
    </main>
  );
}
