import { redirect } from "next/navigation";

import { isLocale, localizePath } from "@/i18n/config";

type LocaleIndexPageProps = {
  params: Promise<{ locale: string }>;
};

export default async function LocaleIndexPage({
  params,
}: LocaleIndexPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    redirect(localizePath("ar", "/dashboard"));
  }

  redirect(localizePath(locale, "/dashboard"));
}
