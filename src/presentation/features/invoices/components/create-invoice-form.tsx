"use client";

import { Check, Loader2, Search, UserRound, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import type { SelectablePatient } from "@/domain/entities/appointment";
import type { InvoiceAppointmentOption } from "@/domain/entities/invoice";
import { INVOICE_NOTES_MAX_LENGTH } from "@/domain/policies/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Select } from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";

import { createDraftInvoiceAction } from "../actions/create-draft-invoice-action";
import { initialInvoiceActionState } from "../actions/invoice-action-types";
import { loadInvoiceAppointmentOptionsAction } from "../actions/load-invoice-appointment-options-action";
import { searchInvoicePatientsAction } from "../actions/search-invoice-patients-action";
import { formatInvoiceDateTime } from "../lib/format";

const SEARCH_DEBOUNCE_MS = 350;

export function CreateInvoiceForm({
  locale,
  timeZone,
}: {
  locale: Locale;
  timeZone: string;
}) {
  const t = useTranslations("Invoices");
  const [state, formAction, isPending] = useActionState(
    createDraftInvoiceAction,
    initialInvoiceActionState,
  );

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SelectablePatient[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [selected, setSelected] = useState<SelectablePatient | null>(null);
  const [appointments, setAppointments] = useState<InvoiceAppointmentOption[]>(
    [],
  );
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(false);
  const [appointmentsFailed, setAppointmentsFailed] = useState(false);
  const searchRequest = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = query.trim();

      if (trimmed.length === 0) {
        searchRequest.current += 1;
        setResults([]);
        setIsSearching(false);
        return;
      }

      const requestId = searchRequest.current + 1;
      searchRequest.current = requestId;
      setIsSearching(true);

      void searchInvoicePatientsAction({ locale, term: trimmed })
        .then((result) => {
          if (searchRequest.current !== requestId) {
            return;
          }

          setSearchFailed(result.status !== "ok");
          setResults(result.status === "ok" ? result.patients : []);
        })
        .finally(() => {
          if (searchRequest.current === requestId) {
            setIsSearching(false);
          }
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [query, locale]);

  function selectPatient(patient: SelectablePatient) {
    setSelected(patient);
    setQuery("");
    setResults([]);
    setSearchFailed(false);
    setAppointments([]);
    setAppointmentsFailed(false);
    setIsLoadingAppointments(true);

    void loadInvoiceAppointmentOptionsAction({
      locale,
      patientId: patient.id,
    })
      .then((result) => {
        setAppointmentsFailed(result.status !== "ok");
        setAppointments(result.status === "ok" ? result.options : []);
      })
      .finally(() => {
        setIsLoadingAppointments(false);
      });
  }

  const patientError =
    state.status === "error" ? state.fieldErrors?.patientId : undefined;
  const dueDateError =
    state.status === "error" ? state.fieldErrors?.dueDate : undefined;
  const notesError =
    state.status === "error" ? state.fieldErrors?.notes : undefined;

  return (
    <form action={formAction} className="space-y-6">
      <input name="locale" type="hidden" value={locale} />
      <input name="patientId" type="hidden" value={selected?.id ?? ""} />

      {state.status === "error" ? (
        <Alert variant="error">
          {state.errorCode === "validation"
            ? t("errors.validation")
            : t(`errors.${state.errorCode}`)}
        </Alert>
      ) : null}

      <Field
        error={patientError ? t(`validation.${patientError}`) : undefined}
        hint={t("new.patientPlaceholder")}
        id="patient-search"
        label={t("new.patient")}
      >
        {selected ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                <UserRound aria-hidden="true" className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {selected.fullName}
                </p>
                <p className="text-xs text-slate-500">{selected.phone}</p>
              </div>
            </div>
            <Button
              onClick={() => {
                setSelected(null);
                setAppointments([]);
              }}
              size="sm"
              type="button"
              variant="ghost"
            >
              <X aria-hidden="true" className="size-4" />
              {t("new.changePatient")}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                aria-label={t("new.patientPlaceholder")}
                autoComplete="off"
                className="ps-10"
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchFailed(false);
                }}
                placeholder={t("new.patientPlaceholder")}
                value={query}
              />
            </div>
            {isSearching ? (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                {t("new.searching")}
              </p>
            ) : null}
            {!isSearching && searchFailed ? (
              <p className="text-xs text-rose-600">{t("new.searchFailed")}</p>
            ) : null}
            {!isSearching && !searchFailed && query.trim() && results.length === 0 ? (
              <p className="text-xs text-slate-500">{t("new.noPatients")}</p>
            ) : null}
            {results.length > 0 ? (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {results.map((patient) => (
                  <li key={patient.id}>
                    <button
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-slate-50"
                      onClick={() => selectPatient(patient)}
                      type="button"
                    >
                      <span>
                        <span className="block text-sm font-semibold text-slate-900">
                          {patient.fullName}
                        </span>
                        <span className="block text-xs text-slate-500">
                          {patient.phone}
                        </span>
                      </span>
                      <Check
                        aria-hidden="true"
                        className="size-4 text-brand-600"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </Field>

      <Field
        hint={t("new.appointmentHint")}
        id="appointmentId"
        label={t("new.appointment")}
      >
        <Select
          disabled={!selected || isLoadingAppointments}
          id="appointmentId"
          name="appointmentId"
          defaultValue=""
        >
          <option value="">{t("new.appointmentNone")}</option>
          {appointments.map((appointment) => (
            <option key={appointment.id} value={appointment.id}>
              {formatInvoiceDateTime(
                appointment.startAt,
                locale,
                timeZone,
              )}
              {appointment.reason ? ` — ${appointment.reason}` : ""}
            </option>
          ))}
        </Select>
        {appointmentsFailed ? (
          <p className="mt-1 text-xs text-rose-600">
            {t("new.appointmentsFailed")}
          </p>
        ) : null}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          error={dueDateError ? t(`validation.${dueDateError}`) : undefined}
          id="dueDate"
          label={t("new.dueDate")}
        >
          <Input id="dueDate" name="dueDate" type="date" />
        </Field>
      </div>

      <Field
        error={notesError ? t(`validation.${notesError}`) : undefined}
        id="notes"
        label={t("new.notes")}
      >
        <Textarea
          id="notes"
          maxLength={INVOICE_NOTES_MAX_LENGTH}
          name="notes"
          placeholder={t("new.notesPlaceholder")}
        />
      </Field>

      <div className="flex justify-end gap-3">
        <Button disabled={isPending || !selected} type="submit">
          {isPending ? t("new.submitting") : t("new.submit")}
        </Button>
      </div>
    </form>
  );
}
