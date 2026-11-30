"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { AppointmentStatus } from "@/domain/entities/appointment";
import { allowedStatusTransitions } from "@/domain/policies/appointment";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Textarea } from "@/presentation/components/ui/textarea";

import { changeAppointmentStatusAction } from "../actions/change-appointment-status-action";

const TRANSITION_ORDER: readonly AppointmentStatus[] = [
  "confirmed",
  "completed",
  "no_show",
  "cancelled",
];

export function AppointmentStatusControls({
  locale,
  appointmentId,
  status,
}: {
  locale: Locale;
  appointmentId: string;
  status: AppointmentStatus;
}) {
  const t = useTranslations("Appointments");
  const router = useRouter();
  const [pending, setPending] = useState<AppointmentStatus | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancellationReason, setCancellationReason] = useState("");

  const transitions = allowedStatusTransitions(status).sort(
    (a, b) => TRANSITION_ORDER.indexOf(a) - TRANSITION_ORDER.indexOf(b),
  );

  async function run(target: AppointmentStatus, reason: string) {
    setPending(target);
    setErrorCode(null);
    setSuccess(false);

    try {
      const result = await changeAppointmentStatusAction({
        locale,
        appointmentId,
        status: target,
        cancellationReason: reason,
      });

      if (result.status === "error") {
        setErrorCode(result.errorCode);
      } else if (result.status === "status_changed") {
        setSuccess(true);
        setConfirmingCancel(false);
        setCancellationReason("");
        router.refresh();
      }
    } catch {
      setErrorCode("unexpected");
    }

    setPending(null);
  }

  if (transitions.length === 0) {
    return null;
  }

  return (
    <section
      aria-busy={pending !== null || undefined}
      aria-label={t("details.statusActions")}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft"
    >
      <h2 className="text-base font-bold text-slate-900">
        {t("details.statusActions")}
      </h2>

      {success ? (
        <Alert className="mt-3" variant="success">
          {t("statusChange.success")}
        </Alert>
      ) : null}

      {errorCode ? (
        <Alert className="mt-3" title={t("statusChange.failed")} variant="error">
          {t(`errors.${errorCode}`)}
        </Alert>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {transitions
          .filter((target) => target !== "cancelled")
          .map((target) => (
            <Button
              disabled={pending !== null}
              key={target}
              onClick={() => void run(target, "")}
              size="sm"
              type="button"
              variant={target === "confirmed" ? "primary" : "secondary"}
            >
              {pending === target
                ? t("statusChange.working")
                : t(`statusChange.${target}`)}
            </Button>
          ))}

        {transitions.includes("cancelled") ? (
          <Button
            disabled={pending !== null}
            onClick={() => {
              setConfirmingCancel(true);
              setErrorCode(null);
              setSuccess(false);
            }}
            size="sm"
            type="button"
            variant="danger"
          >
            {t("statusChange.cancelled")}
          </Button>
        ) : null}
      </div>

      {confirmingCancel ? (
        <div className="mt-4 space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4">
          <div>
            <p className="text-sm font-bold text-rose-900">
              {t("statusChange.confirmCancelTitle")}
            </p>
            <p className="mt-0.5 text-sm text-rose-800">
              {t("statusChange.confirmCancelDescription")}
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              className="text-xs font-semibold text-rose-900"
              htmlFor="appointment-cancellation-reason"
            >
              {t("statusChange.cancellationReason")}
            </label>
            <Textarea
              id="appointment-cancellation-reason"
              maxLength={300}
              onChange={(event) => setCancellationReason(event.target.value)}
              placeholder={t("statusChange.cancellationReasonPlaceholder")}
              value={cancellationReason}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={pending !== null}
              onClick={() => void run("cancelled", cancellationReason)}
              size="sm"
              type="button"
              variant="danger"
            >
              {pending === "cancelled"
                ? t("statusChange.working")
                : t("statusChange.confirm")}
            </Button>
            <Button
              disabled={pending !== null}
              onClick={() => {
                setConfirmingCancel(false);
                setCancellationReason("");
              }}
              size="sm"
              type="button"
              variant="secondary"
            >
              {t("statusChange.keep")}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
