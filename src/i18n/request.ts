import * as rootParams from "next/root-params";
import { notFound } from "next/navigation";
import { getRequestConfig } from "next-intl/server";

import { isLocale, type Locale } from "./config";

const messageLoaders = {
  ar: () => import("../messages/ar.json").then((module) => module.default),
  en: () => import("../messages/en.json").then((module) => module.default),
} satisfies Record<Locale, () => Promise<Record<string, unknown>>>;

export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramLocale = await rootParams.locale();

    if (!isLocale(paramLocale)) {
      notFound();
    }

    locale = paramLocale;
  }

  if (!isLocale(locale)) {
    notFound();
  }

  return {
    locale,
    messages: await messageLoaders[locale](),
  };
});
