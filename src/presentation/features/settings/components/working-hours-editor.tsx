"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";

import {
  WEEKDAYS,
  type Weekday,
  type WorkingHours,
} from "@/domain/entities/working-hours";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Badge } from "@/presentation/components/ui/badge";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";

import { deleteWorkingHourAction } from "../actions/delete-working-hour-action";
import { saveWorkingHourAction } from "../actions/save-working-hour-action";
import {
  initialSettingsActionState,
  type SettingsActionState,
} from "../actions/settings-action-types";

export interface WorkingHoursEditorProps {
  locale: Locale;
  periods: readonly WorkingHours[];
  hasTimeZone: boolean;
}

function groupByWeekday(
  periods: readonly WorkingHours[],
): Map<Weekday, WorkingHours[]> {
  const grouped = new Map<Weekday, WorkingHours[]>();

  for (const weekday of WEEKDAYS) {
    grouped.set(weekday, []);
  }

  for (const period of periods) {
    grouped.get(period.weekday)?.push(period);
  }

  return grouped;
}

function validationMessage(
  state: SettingsActionState,
  field: "opensAt" | "closesAt",
): string | undefined {
  if (state.status !== "error") {
    return undefined;
  }

  const code = state.fieldErrors?.[field];

  return code ? `validation.${code}` : undefined;
}

export function WorkingHoursEditor({
  locale,
  periods,
  hasTimeZone,
}: WorkingHoursEditorProps) {
  const t = useTranslations("Settings");
  const grouped = groupByWeekday(periods);

  return (
    <div className="space-y-4">
      {!hasTimeZone ? (
        <Alert variant="warning">{t("hours.timezoneWarning")}</Alert>
      ) : null}

      <div className="space-y-4">
        {WEEKDAYS.map((weekday) => {
          const dayPeriods = grouped.get(weekday) ?? [];

          return (
            <section
              className="rounded-xl border border-slate-200 bg-white"
              key={weekday}
            >
              <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3">
                <h3 className="text-sm font-bold text-slate-900">
                  {t(`weekdays.${weekday}`)}
                </h3>
                <Badge variant={dayPeriods.length ? "brand" : "neutral"}>
                  {dayPeriods.length
                    ? t("hours.periods", { count: dayPeriods.length })
                    : t("hours.closed")}
                </Badge>
              </header>

              <div className="space-y-3 p-4">
                {dayPeriods.length === 0 ? (
                  <p className="text-xs leading-6 text-slate-500">
                    {t("hours.emptyDay")}
                  </p>
                ) : (
                  dayPeriods.map((period) => (
                    <PeriodRow
                      key={period.id}
                      locale={locale}
                      period={period}
                    />
                  ))
                )}

                <AddPeriodForm locale={locale} weekday={weekday} />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function PeriodRow({
  locale,
  period,
}: {
  locale: Locale;
  period: WorkingHours;
}) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    saveWorkingHourAction,
    initialSettingsActionState,
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteWorkingHourAction,
    initialSettingsActionState,
  );

  useEffect(() => {
    if (state.status === "saved" || deleteState.status === "saved") {
      router.refresh();
    }
  }, [state, deleteState, router]);

  const opensError = validationMessage(state, "opensAt");
  const closesError = validationMessage(state, "closesAt");
  const generalError =
    state.status === "error" && state.errorCode !== "validation"
      ? t(`errors.${state.errorCode}`)
      : undefined;

  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <form action={formAction} className="grid flex-1 gap-3 sm:grid-cols-2">
          <input name="locale" type="hidden" value={locale} />
          <input name="id" type="hidden" value={period.id} />
          <input name="weekday" type="hidden" value={period.weekday} />

          <Field
            error={opensError ? t(opensError) : undefined}
            id={`opens-${period.id}`}
            label={t("hours.opensAt")}
          >
            <Input
              aria-describedby={
                opensError ? `opens-${period.id}-error` : undefined
              }
              defaultValue={period.opensAt}
              dir="ltr"
              id={`opens-${period.id}`}
              invalid={Boolean(opensError)}
              name="opensAt"
              required
              type="time"
            />
          </Field>

          <Field
            error={closesError ? t(closesError) : undefined}
            id={`closes-${period.id}`}
            label={t("hours.closesAt")}
          >
            <Input
              aria-describedby={
                closesError ? `closes-${period.id}-error` : undefined
              }
              defaultValue={period.closesAt}
              dir="ltr"
              id={`closes-${period.id}`}
              invalid={Boolean(closesError)}
              name="closesAt"
              required
              type="time"
            />
          </Field>

          <div className="flex justify-end sm:col-span-2">
            <Button
              className="w-full sm:w-auto"
              isLoading={isPending}
              size="sm"
              type="submit"
              variant="secondary"
            >
              <Save aria-hidden="true" className="size-4" />
              {isPending ? t("saving") : t("hours.savePeriod")}
            </Button>
          </div>
        </form>

        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (!window.confirm(t("hours.confirmDelete"))) {
              event.preventDefault();
            }
          }}
        >
          <input name="locale" type="hidden" value={locale} />
          <input name="id" type="hidden" value={period.id} />
          <Button
            aria-label={t("hours.deletePeriod")}
            disabled={isDeleting}
            size="sm"
            title={t("hours.deletePeriod")}
            type="submit"
            variant="ghost"
          >
            <Trash2 aria-hidden="true" className="size-4 text-rose-600" />
            <span className="sr-only">{t("hours.deletePeriod")}</span>
          </Button>
        </form>
      </div>

      {generalError ? (
        <p className="mt-3 text-xs font-medium text-rose-600" role="alert">
          {generalError}
        </p>
      ) : null}

      {state.status === "saved" ? (
        <p className="mt-3 text-xs font-medium text-emerald-700" role="status">
          {t("saved")}
        </p>
      ) : null}

      {deleteState.status === "error" ? (
        <p className="mt-3 text-xs font-medium text-rose-600" role="alert">
          {t(`errors.${deleteState.errorCode}`)}
        </p>
      ) : null}
    </div>
  );
}

function AddPeriodForm({
  locale,
  weekday,
}: {
  locale: Locale;
  weekday: Weekday;
}) {
  const t = useTranslations("Settings");
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState(
    saveWorkingHourAction,
    initialSettingsActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  const opensError = validationMessage(state, "opensAt");
  const closesError = validationMessage(state, "closesAt");
  const generalError =
    state.status === "error" && state.errorCode !== "validation"
      ? t(`errors.${state.errorCode}`)
      : undefined;

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-2"
      noValidate
      ref={formRef}
    >
      <input name="locale" type="hidden" value={locale} />
      <input name="weekday" type="hidden" value={weekday} />

      <Field
        error={opensError ? t(opensError) : undefined}
        id={`add-opens-${weekday}`}
        label={t("hours.opensAt")}
      >
        <Input
          aria-describedby={opensError ? `add-opens-${weekday}-error` : undefined}
          dir="ltr"
          id={`add-opens-${weekday}`}
          invalid={Boolean(opensError)}
          name="opensAt"
          required
          type="time"
        />
      </Field>

      <Field
        error={closesError ? t(closesError) : undefined}
        id={`add-closes-${weekday}`}
        label={t("hours.closesAt")}
      >
        <Input
          aria-describedby={
            closesError ? `add-closes-${weekday}-error` : undefined
          }
          dir="ltr"
          id={`add-closes-${weekday}`}
          invalid={Boolean(closesError)}
          name="closesAt"
          required
          type="time"
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
        <Button
          isLoading={isPending}
          size="sm"
          type="submit"
          variant="secondary"
        >
          <Plus aria-hidden="true" className="size-4" />
          {isPending ? t("saving") : t("hours.addPeriod")}
        </Button>

        {generalError ? (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {generalError}
          </p>
        ) : null}
      </div>
    </form>
  );
}
