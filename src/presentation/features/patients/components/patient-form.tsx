"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useActionState } from "react";

import {
  ALLOWED_PATIENT_PHOTO_TYPES,
  MAX_PATIENT_PHOTO_SIZE_BYTES,
} from "@/application/validation/patient-photo";
import type { PatientGender } from "@/domain/entities/patient";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Select } from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";

import { checkPatientDuplicateAction } from "../actions/check-duplicate-action";
import { createPatientAction } from "../actions/create-patient-action";
import {
  initialPatientActionState,
  type PatientDuplicateCheckState,
} from "../actions/patient-action-types";
import { removePatientPhotoAction } from "../actions/remove-patient-photo-action";
import { updatePatientAction } from "../actions/update-patient-action";

type ClientPhotoError = "photo_too_large" | "photo_type_invalid";

const GENDERS: readonly PatientGender[] = [
  "female",
  "male",
  "other",
  "prefer_not_to_say",
];

export interface PatientFormPatient {
  readonly id: string;
  readonly fullName: string;
  readonly phone: string;
  readonly email: string | null;
  readonly dateOfBirth: string | null;
  readonly gender: PatientGender | null;
  readonly address: string | null;
  readonly notes: string | null;
  readonly hasPhoto: boolean;
}

export function PatientForm({
  locale,
  mode,
  patient,
  photoUrl,
}: {
  locale: Locale;
  mode: "create" | "edit";
  patient?: PatientFormPatient;
  photoUrl: string | null;
}) {
  const t = useTranslations("Patients");
  const router = useRouter();
  const action = mode === "create" ? createPatientAction : updatePatientAction;
  const [state, formAction, isPending] = useActionState(
    action,
    initialPatientActionState,
  );
  const [removeState, removeFormAction, isRemoving] = useActionState(
    removePatientPhotoAction,
    initialPatientActionState,
  );

  const [fullName, setFullName] = useState(patient?.fullName ?? "");
  const [phone, setPhone] = useState(patient?.phone ?? "");
  const [duplicate, setDuplicate] = useState<{
    digits: string;
    state: PatientDuplicateCheckState;
  } | null>(null);
  const [clientPhotoError, setClientPhotoError] =
    useState<ClientPhotoError | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const hasNonFieldError =
    state.status === "error" && state.errorCode !== "validation";
  const phoneDigits = phone.replace(/\D/g, "");
  // A stale warning is never shown for a different or too-short phone number.
  const duplicateState: PatientDuplicateCheckState =
    duplicate && duplicate.digits === phoneDigits && phoneDigits.length >= 5
      ? duplicate.state
      : { status: "idle" };
  const photoRemoved =
    removeState.status === "photo_removed" ||
    removeState.status === "photo_removed_cleanup_failed";

  useEffect(() => {
    const digits = phone.replace(/\D/g, "");

    if (digits.length < 5) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const result = await checkPatientDuplicateAction({
        locale,
        fullName,
        phone,
        excludeId: patient?.id,
      });

      if (!cancelled) {
        setDuplicate({ digits, state: result });
      }
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fullName, phone, locale, patient?.id]);

  useEffect(() => {
    if (photoRemoved) {
      router.refresh();
    }
  }, [photoRemoved, router]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function resetPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setPreviewUrl(null);
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      setClientPhotoError(null);
      setPhotoName(null);
      resetPreview();
      return;
    }

    if (file.size > MAX_PATIENT_PHOTO_SIZE_BYTES) {
      setClientPhotoError("photo_too_large");
      setPhotoName(null);
      resetPreview();
      event.target.value = "";
      return;
    }

    if (
      file.type &&
      !(ALLOWED_PATIENT_PHOTO_TYPES as readonly string[]).includes(file.type)
    ) {
      setClientPhotoError("photo_type_invalid");
      setPhotoName(null);
      resetPreview();
      event.target.value = "";
      return;
    }

    setClientPhotoError(null);
    setPhotoName(file.name);
    resetPreview();

    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
  }

  const displayedPhoto = previewUrl ?? photoUrl;
  const photoError = clientPhotoError
    ? t(`errors.${clientPhotoError}`)
    : undefined;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-5">
        <input name="locale" type="hidden" value={locale} />
        {patient ? (
          <input name="patientId" type="hidden" value={patient.id} />
        ) : null}

        {hasNonFieldError ? (
          <Alert variant="error">{t(`errors.${state.errorCode}`)}</Alert>
        ) : null}

        {removeState.status === "error" ? (
          <Alert variant="error">{t(`errors.${removeState.errorCode}`)}</Alert>
        ) : null}

        {removeState.status === "photo_removed" ? (
          <Alert variant="success">{t("photo.removed")}</Alert>
        ) : null}

        {removeState.status === "photo_removed_cleanup_failed" ? (
          <Alert variant="warning">{t("photo.cleanupFailed")}</Alert>
        ) : null}

        {duplicateState.status === "warning" ? (
          <Alert title={t("duplicate.title")} variant="warning">
            <p>{t("duplicate.description")}</p>
            <ul className="mt-2 space-y-2">
              {duplicateState.candidates.map((candidate) => (
                <li key={candidate.id}>
                  <a
                    className="font-semibold underline underline-offset-2"
                    href={`/${locale}/patients/${candidate.id}`}
                  >
                    {candidate.fullName}
                  </a>
                  <span className="ms-2 text-xs">
                    {candidate.match === "name_and_phone"
                      ? t("duplicate.matchNameAndPhone")
                      : t("duplicate.matchPhone")}
                    {candidate.archived
                      ? ` · ${t("duplicate.archivedSuffix")}`
                      : ""}
                  </span>
                  <span className="ms-2 text-xs" dir="ltr">
                    {candidate.phone}
                  </span>
                </li>
              ))}
            </ul>
          </Alert>
        ) : null}

        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            {t("form.sections.identity")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              error={
                fieldErrors?.fullName ? t(`fields.${fieldErrors.fullName}`) : undefined
              }
              id="fullName"
              label={t("form.fullName")}
            >
              <Input
                autoComplete="name"
                id="fullName"
                invalid={Boolean(fieldErrors?.fullName)}
                maxLength={120}
                name="fullName"
                onChange={(event) => setFullName(event.target.value)}
                placeholder={t("form.fullNamePlaceholder")}
                required
                value={fullName}
              />
            </Field>

            <Field
              error={
                fieldErrors?.phone ? t(`fields.${fieldErrors.phone}`) : undefined
              }
              id="phone"
              label={t("form.phone")}
            >
              <Input
                autoComplete="tel"
                className="text-start"
                dir="ltr"
                id="phone"
                invalid={Boolean(fieldErrors?.phone)}
                maxLength={30}
                name="phone"
                onChange={(event) => setPhone(event.target.value)}
                placeholder={t("form.phonePlaceholder")}
                required
                type="tel"
                value={phone}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              error={
                fieldErrors?.dateOfBirth
                  ? t(`fields.${fieldErrors.dateOfBirth}`)
                  : undefined
              }
              id="dateOfBirth"
              label={t("form.dateOfBirth")}
            >
              <Input
                defaultValue={patient?.dateOfBirth ?? ""}
                id="dateOfBirth"
                invalid={Boolean(fieldErrors?.dateOfBirth)}
                max={today}
                name="dateOfBirth"
                type="date"
              />
            </Field>

            <Field
              error={
                fieldErrors?.gender ? t(`fields.${fieldErrors.gender}`) : undefined
              }
              id="gender"
              label={t("form.gender")}
            >
              <Select
                defaultValue={patient?.gender ?? ""}
                id="gender"
                invalid={Boolean(fieldErrors?.gender)}
                name="gender"
              >
                <option value="">{t("form.genderPlaceholder")}</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {t(`gender.${gender}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            {t("form.sections.contact")}
          </h2>

          <Field
            error={
              fieldErrors?.email ? t(`fields.${fieldErrors.email}`) : undefined
            }
            id="email"
            label={t("form.email")}
          >
            <Input
              autoComplete="email"
              className="text-start"
              defaultValue={patient?.email ?? ""}
              dir="ltr"
              id="email"
              invalid={Boolean(fieldErrors?.email)}
              maxLength={254}
              name="email"
              type="email"
            />
          </Field>

          <Field id="address" label={t("form.address")}>
            <Input
              autoComplete="street-address"
              defaultValue={patient?.address ?? ""}
              id="address"
              maxLength={300}
              name="address"
            />
          </Field>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            {t("form.sections.medical")}
          </h2>

          <Field
            error={
              fieldErrors?.notes ? t(`fields.${fieldErrors.notes}`) : undefined
            }
            id="notes"
            label={t("form.notes")}
          >
            <Textarea
              defaultValue={patient?.notes ?? ""}
              id="notes"
              invalid={Boolean(fieldErrors?.notes)}
              maxLength={2000}
              name="notes"
              placeholder={t("form.notesPlaceholder")}
            />
          </Field>
        </section>

        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            {t("form.sections.photo")}
          </h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-400">
              {displayedPhoto ? (
                <Image
                  alt={t("details.photoAlt", { name: fullName || t("title") })}
                  className="size-full object-cover"
                  height={96}
                  src={displayedPhoto}
                  unoptimized
                  width={96}
                />
              ) : (
                <span>{t("details.noPhoto")}</span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <Field
                error={photoError}
                hint={t("form.photoHint")}
                id="photo"
                label={t("form.choosePhoto")}
              >
                <Input
                  accept={ALLOWED_PATIENT_PHOTO_TYPES.join(",")}
                  className="h-auto py-2 file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                  id="photo"
                  name="photo"
                  onChange={handlePhotoChange}
                  type="file"
                />
              </Field>

              {photoName ? (
                <p className="truncate text-xs text-slate-500" dir="ltr">
                  {t("form.photoSelected", { name: photoName })}
                </p>
              ) : null}

              {patient?.hasPhoto ? (
                <Button
                  formAction={removeFormAction}
                  formNoValidate
                  isLoading={isRemoving}
                  size="sm"
                  type="submit"
                  variant="ghost"
                >
                  {isRemoving
                    ? t("photo.removing")
                    : t("form.removePhoto")}
                </Button>
              ) : null}
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button
            onClick={() => router.back()}
            type="button"
            variant="secondary"
          >
            {t("form.cancel")}
          </Button>
          <Button
            disabled={Boolean(clientPhotoError)}
            isLoading={isPending}
            type="submit"
          >
            {isPending ? t("form.saving") : t("form.save")}
          </Button>
        </div>
      </form>
    </div>
  );
}
