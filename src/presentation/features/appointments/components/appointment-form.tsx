"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, useActionState } from "react";

import type { SelectablePatient } from "@/domain/entities/appointment";
import type { WorkingHours } from "@/domain/entities/working-hours";
import {
  findContainingWorkingPeriod,
  weekdayOfDateOnly,
} from "@/domain/policies/appointment";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Textarea } from "@/presentation/components/ui/textarea";

import { createAppointmentAction } from "../actions/create-appointment-action";
import { initialAppointmentActionState } from "../actions/appointment-action-types";
import { searchAppointmentPatientsAction } from "../actions/search-appointment-patients-action";
import { updateAppointmentAction } from "../actions/update-appointment-action";
import {
  formatClockTime,
  minutesBetweenTimes,
} from "../lib/format";

export interface AppointmentFormPatient {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
}

export interface AppointmentFormInitial {
  readonly appointmentId?: string;
  readonly patient: AppointmentFormPatient | null;
  readonly date: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly reason: string;
  readonly notes: string;
}

const SEARCH_DEBOUNCE_MS = 350;
const MIN_SEARCH_LENGTH = 2;

export function AppointmentForm({
  locale,
  mode,
  initial,
  workingHours,
}: {
  locale: Locale;
  mode: "create" | "edit";
  initial: AppointmentFormInitial;
  workingHours: readonly WorkingHours[];
}) {
  const t = useTranslations("Appointments");
  const action =
    mode === "create" ? createAppointmentAction : updateAppointmentAction;
  const [state, formAction, isPending] = useActionState(
    action,
    initialAppointmentActionState,
  );

  const [selectedPatient, setSelectedPatient] =
    useState<AppointmentFormPatient | null>(initial.patient);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<readonly SelectablePatient[]>([]);
  const [searchState, setSearchState] = useState<
    "idle" | "searching" | "done" | "error"
  >("idle");
  const [date, setDate] = useState(initial.date);
  const [startTime, setStartTime] = useState(initial.startTime);
  const [endTime, setEndTime] = useState(initial.endTime);
  const [reason, setReason] = useState(initial.reason);
  const [notes, setNotes] = useState(initial.notes);

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const hasNonFieldError =
    state.status === "error" && state.errorCode !== "validation";

  useEffect(() => {
    const term = query.trim();

    if (term.length < MIN_SEARCH_LENGTH) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchState("searching");
      const result = await searchAppointmentPatientsAction({
        locale,
        term,
      });

      if (cancelled) {
        return;
      }

      if (result.status === "ok") {
        setResults(result.patients);
        setSearchState("done");
      } else {
        setResults([]);
        setSearchState("error");
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [locale, query]);

  const weekday = useMemo(() => weekdayOfDateOnly(date), [date]);
  const periods = useMemo(
    () =>
      weekday === null
        ? []
        : workingHours.filter((period) => period.weekday === weekday),
    [weekday, workingHours],
  );
  const duration = minutesBetweenTimes(startTime, endTime);
  const timesAreComplete = Boolean(startTime && endTime);
  const fitsWorkingHours =
    weekday !== null &&
    findContainingWorkingPeriod(periods, weekday, startTime, endTime) !==
      undefined;

  function fieldError(field: keyof NonNullable<typeof fieldErrors>): string | undefined {
    const code = fieldErrors?.[field];

    return code ? t(`fields.${code}`) : undefined;
  }

  return (
    <form action={formAction} className="space-y-5">
      <input name="locale" type="hidden" value={locale} />
      {initial.appointmentId ? (
        <input
          name="appointmentId"
          type="hidden"
          value={initial.appointmentId}
        />
      ) : null}
      <input
        name="patientId"
        type="hidden"
        value={selectedPatient?.id ?? ""}
      />

      {hasNonFieldError ? (
        <Alert title={t("errors.validation")} variant="error">
          {t(`errors.${state.errorCode}`)}
        </Alert>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-900">
          {t("form.patient")}
        </p>

        {selectedPatient ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">
                {selectedPatient.fullName}
              </p>
              <p className="text-xs text-slate-600" dir="ltr">
                {selectedPatient.phone}
              </p>
            </div>
            <Button
              onClick={() => {
                setSelectedPatient(null);
                setQuery("");
              }}
              size="sm"
              type="button"
              variant="secondary"
            >
              {t("form.changePatient")}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <Input
              aria-label={t("form.patientSearchLabel")}
              invalid={Boolean(fieldErrors?.patientId)}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);

                if (value.trim().length < MIN_SEARCH_LENGTH) {
                  setResults([]);
                  setSearchState("idle");
                }
              }}
              placeholder={t("form.patientSearchPlaceholder")}
              type="search"
              value={query}
            />
            {searchState === "searching" ? (
              <p className="text-xs text-slate-500">
                {t("form.patientSearching")}
              </p>
            ) : null}
            {searchState === "error" ? (
              <p className="text-xs font-medium text-rose-600">
                {t("errors.network")}
              </p>
            ) : null}
            {searchState === "done" && results.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t("form.patientNoResults")}
              </p>
            ) : null}
            {results.length > 0 ? (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                {results.map((patient) => (
                  <li key={patient.id}>
                    <button
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start transition hover:bg-slate-50"
                      onClick={() => {
                        setSelectedPatient({
                          id: patient.id,
                          fullName: patient.fullName,
                          phone: patient.phone,
                        });
                        setResults([]);
                        setQuery("");
                      }}
                      type="button"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {patient.fullName}
                        </span>
                        <span
                          className="block text-xs text-slate-500"
                          dir="ltr"
                        >
                          {patient.phone}
                        </span>
                      </span>
                      <span className="text-xs font-semibold text-brand-700">
                        {t("form.selectPatient")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {fieldErrors?.patientId ? (
              <p className="text-xs font-medium text-rose-600">
                {fieldError("patientId")}
              </p>
            ) : null}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          error={fieldError("date")}
          id="appointment-date"
          label={t("form.date")}
        >
          <Input
            id="appointment-date"
            invalid={Boolean(fieldErrors?.date)}
            name="date"
            onChange={(event) => setDate(event.target.value)}
            required
            type="date"
            value={date}
          />
        </Field>
        <Field
          error={fieldError("startTime")}
          id="appointment-start"
          label={t("form.startTime")}
        >
          <Input
            id="appointment-start"
            invalid={Boolean(fieldErrors?.startTime)}
            name="startTime"
            onChange={(event) => setStartTime(event.target.value)}
            required
            type="time"
            value={startTime}
          />
        </Field>
        <Field
          error={fieldError("endTime")}
          hint={
            duration
              ? t("form.durationMinutes", { minutes: duration })
              : t("form.duration")
          }
          id="appointment-end"
          label={t("form.endTime")}
        >
          <Input
            id="appointment-end"
            invalid={Boolean(fieldErrors?.endTime)}
            name="endTime"
            onChange={(event) => setEndTime(event.target.value)}
            required
            type="time"
            value={endTime}
          />
        </Field>
      </div>

      {date && timesAreComplete ? (
        periods.length === 0 ? (
          <Alert title={t("form.closedDay")} variant="warning">
            {t("calendar.closedDescription")}
          </Alert>
        ) : !fitsWorkingHours ? (
          <Alert title={t("form.outsideHours")} variant="warning">
            {t("form.openPeriod", {
              periods: periods
                .map(
                  (period) =>
                    `${formatClockTime(period.opensAt, locale) ?? period.opensAt} – ${
                      formatClockTime(period.closesAt, locale) ?? period.closesAt
                    }`,
                )
                .join(" · "),
            })}
          </Alert>
        ) : null
      ) : null}

      <Field
        error={fieldError("reason")}
        id="appointment-reason"
        label={t("form.reason")}
      >
        <Input
          id="appointment-reason"
          invalid={Boolean(fieldErrors?.reason)}
          maxLength={200}
          name="reason"
          onChange={(event) => setReason(event.target.value)}
          placeholder={t("form.reasonPlaceholder")}
          value={reason}
        />
      </Field>

      <Field
        error={fieldError("notes")}
        id="appointment-notes"
        label={t("form.notes")}
      >
        <Textarea
          id="appointment-notes"
          invalid={Boolean(fieldErrors?.notes)}
          maxLength={1000}
          name="notes"
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t("form.notesPlaceholder")}
          value={notes}
        />
      </Field>

      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={isPending} type="submit">
          {isPending ? t("form.saving") : t("form.save")}
        </Button>
        <Link
          className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          href={
            initial.appointmentId
              ? `/${locale}/appointments/${initial.appointmentId}`
              : `/${locale}/appointments`
          }
        >
          {t("form.cancel")}
        </Link>
      </div>
    </form>
  );
}
