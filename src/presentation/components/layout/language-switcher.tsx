"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { localeLabel, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { setLocaleAction } from "@/presentation/features/locale/actions/set-locale-action";

export function LanguageSwitcher({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const pathname = usePathname();
  const t = useTranslations("Common");

  return (
    <form
      action={setLocaleAction}
      aria-label={t("language")}
      className={cn(
        "inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5",
        className,
      )}
      role="group"
    >
      <input name="path" type="hidden" value={pathname} />

      {locales.map((item) =>
        item === locale ? (
          <span
            aria-current="true"
            className="flex h-8 items-center rounded-md bg-white px-2.5 text-xs font-semibold text-slate-900 shadow-sm"
            key={item}
          >
            {localeLabel[item]}
          </span>
        ) : (
          <button
            className="flex h-8 items-center rounded-md px-2.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800"
            key={item}
            name="locale"
            type="submit"
            value={item}
          >
            {localeLabel[item]}
          </button>
        ),
      )}
    </form>
  );
}
