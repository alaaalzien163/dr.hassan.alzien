"use client";

import { Archive, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useActionState } from "react";

import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";

import { archivePatientAction } from "../actions/archive-patient-action";
import { initialPatientActionState } from "../actions/patient-action-types";
import { restorePatientAction } from "../actions/restore-patient-action";

export function PatientArchiveButton({
  locale,
  patientId,
  patientName,
  mode,
  redirectTo,
  size = "sm",
}: {
  locale: Locale;
  patientId: string;
  patientName: string;
  mode: "archive" | "restore";
  redirectTo?: string;
  size?: "sm" | "md";
}) {
  const t = useTranslations("Patients");
  const router = useRouter();
  const action = mode === "archive" ? archivePatientAction : restorePatientAction;
  const [state, formAction, isPending] = useActionState(
    action,
    initialPatientActionState,
  );
  const [isOpen, setIsOpen] = useState(false);
  const isDone = state.status === "archived" || state.status === "restored";

  useEffect(() => {
    if (!isDone) {
      return;
    }

    if (redirectTo) {
      router.push(redirectTo);
    } else {
      router.refresh();
    }
  }, [isDone, redirectTo, router]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const isArchive = mode === "archive";
  const showDialog = isOpen && !isDone;

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        size={size}
        type="button"
        variant={isArchive ? "secondary" : "primary"}
      >
        {isArchive ? (
          <Archive aria-hidden="true" className="size-4" />
        ) : (
          <RotateCcw aria-hidden="true" className="size-4" />
        )}
        {isArchive ? t("table.archive") : t("table.restore")}
      </Button>

      {showDialog ? (
        <div
          aria-labelledby="patient-archive-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              className="text-lg font-bold text-slate-900"
              id="patient-archive-title"
            >
              {isArchive ? t("archive.title") : t("archive.restoreTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {isArchive
                ? t("archive.description")
                : t("archive.restoreDescription")}
            </p>
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
              {patientName}
            </p>

            {state.status === "error" ? (
              <div className="mt-4">
                <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>
              </div>
            ) : null}

            <form action={formAction} className="mt-5 flex justify-end gap-2">
              <input name="locale" type="hidden" value={locale} />
              <input name="patientId" type="hidden" value={patientId} />
              <Button
                onClick={() => setIsOpen(false)}
                type="button"
                variant="ghost"
              >
                {t("archive.cancel")}
              </Button>
              <Button
                isLoading={isPending}
                type="submit"
                variant={isArchive ? "danger" : "primary"}
              >
                {isArchive
                  ? isPending
                    ? t("archive.archiving")
                    : t("archive.confirm")
                  : isPending
                    ? t("archive.restoring")
                    : t("archive.restoreConfirm")}
              </Button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
