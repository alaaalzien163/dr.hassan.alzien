import { getTranslations } from "next-intl/server";

export default async function SettingsLoading() {
  const t = await getTranslations("Common");

  return (
    <div
      aria-busy="true"
      className="mx-auto w-full max-w-5xl space-y-6"
      role="status"
    >
      <span className="sr-only">{t("loading")}</span>

      <div className="space-y-2">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-4 w-80 animate-pulse rounded bg-slate-100" />
      </div>

      {[0, 1, 2].map((index) => (
        <div
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
          key={index}
        >
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-slate-100" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((field) => (
              <div className="space-y-2" key={field}>
                <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
