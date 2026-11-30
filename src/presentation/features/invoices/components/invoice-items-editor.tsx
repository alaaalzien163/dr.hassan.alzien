"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";

import type {
  InvoiceBalance,
  InvoiceItem,
  InvoiceServiceOption,
} from "@/domain/entities/invoice";
import type { Locale } from "@/i18n/config";
import { Alert } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Field } from "@/presentation/components/ui/field";
import { Input } from "@/presentation/components/ui/input";
import { Select } from "@/presentation/components/ui/select";
import { formatMoneyInput } from "@/domain/policies/money";

import { addInvoiceItemAction } from "../actions/add-invoice-item-action";
import { initialInvoiceActionState } from "../actions/invoice-action-types";
import { removeInvoiceItemAction } from "../actions/remove-invoice-item-action";
import { updateInvoiceItemAction } from "../actions/update-invoice-item-action";
import {
  formatInvoiceMoney,
  formatInvoiceQuantity,
} from "../lib/format";
import { InvoiceDialog } from "./invoice-dialog";

export function InvoiceItemsEditor({
  locale,
  invoiceId,
  items,
  services,
  balance,
  currencyCode,
}: {
  locale: Locale;
  invoiceId: string;
  items: readonly InvoiceItem[];
  services: readonly InvoiceServiceOption[];
  balance: InvoiceBalance;
  currencyCode: string | null;
}) {
  const t = useTranslations("Invoices.editor");
  const [addOpen, setAddOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [removingItem, setRemovingItem] = useState<InvoiceItem | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t("itemsTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t("itemsDescription")}</p>
        </div>
        <Button
          disabled={services.length === 0}
          onClick={() => setAddOpen(true)}
          size="sm"
          type="button"
        >
          <Plus aria-hidden="true" className="size-4" />
          {t("addItem")}
        </Button>
      </div>

      {services.length === 0 ? (
        <Alert variant="warning">{t("noServices")}</Alert>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
          {t("emptyItems")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[42rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold tracking-wide text-slate-500 uppercase">
                <th className="px-3 py-2 text-start">{t("itemName")}</th>
                <th className="px-3 py-2 text-start">{t("itemQuantity")}</th>
                <th className="px-3 py-2 text-start">{t("itemUnitPrice")}</th>
                <th className="px-3 py-2 text-start">{t("itemLineTotal")}</th>
                <th className="px-3 py-2 text-end">{t("itemActions")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) =>
                editingItemId === item.id ? (
                  <EditItemRow
                    balancePaidMinor={balance.paidMinor}
                    currencyCode={currencyCode}
                    invoiceId={invoiceId}
                    item={item}
                    key={item.id}
                    locale={locale}
                    onDone={() => setEditingItemId(null)}
                  />
                ) : (
                  <tr
                    className="border-b border-slate-100 last:border-0"
                    key={item.id}
                  >
                    <td className="px-3 py-3 font-medium text-slate-900">
                      {locale === "ar"
                        ? item.nameAr
                        : (item.nameEn || item.nameAr)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {formatInvoiceQuantity(
                        item.quantityHundredths,
                        locale,
                      )}
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      {formatInvoiceMoney(
                        item.unitPriceMinor,
                        locale,
                        currencyCode,
                      )}
                    </td>
                    <td className="px-3 py-3 font-semibold text-slate-900">
                      {formatInvoiceMoney(
                        item.lineTotalMinor,
                        locale,
                        currencyCode,
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          onClick={() => setEditingItemId(item.id)}
                          size="sm"
                          type="button"
                          variant="ghost"
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                          {t("editItem")}
                        </Button>
                        <Button
                          onClick={() => setRemovingItem(item)}
                          size="sm"
                          type="button"
                          variant="ghost"
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                          {t("removeItem")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}

      <InvoiceDialog
        onClose={() => setAddOpen(false)}
        open={addOpen}
        title={t("addItemTitle")}
      >
        <AddItemForm
          invoiceId={invoiceId}
          locale={locale}
          onDone={() => setAddOpen(false)}
          services={services}
        />
      </InvoiceDialog>

      <InvoiceDialog
        onClose={() => setRemovingItem(null)}
        open={removingItem !== null}
        title={t("removeConfirmTitle")}
      >
        {removingItem ? (
          <RemoveItemForm
            invoiceId={invoiceId}
            item={removingItem}
            locale={locale}
            onDone={() => setRemovingItem(null)}
          />
        ) : null}
      </InvoiceDialog>
    </div>
  );
}

function AddItemForm({
  locale,
  invoiceId,
  services,
  onDone,
}: {
  locale: Locale;
  invoiceId: string;
  services: readonly InvoiceServiceOption[];
  onDone: () => void;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [state, formAction, isPending] = useActionState(
    addInvoiceItemAction,
    initialInvoiceActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  const selectedService = services.find((service) => service.id === serviceId);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-4">
      <input name="locale" type="hidden" value={locale} />
      <input name="invoiceId" type="hidden" value={invoiceId} />

      {state.status === "error" ? (
        <Alert variant="error">
          {state.errorCode === "validation"
            ? tErrors("validation")
            : tErrors(state.errorCode)}
        </Alert>
      ) : null}

      <Field
        error={
          fieldErrors?.serviceId
            ? tValidation(fieldErrors.serviceId)
            : undefined
        }
        id="add-item-service"
        label={t("service")}
      >
        <Select
          id="add-item-service"
          name="serviceId"
          onChange={(event) => setServiceId(event.target.value)}
          value={serviceId}
        >
          <option disabled value="">
            {t("servicePlaceholder")}
          </option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {locale === "ar" ? service.nameAr : service.nameEn}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          error={
            fieldErrors?.quantity
              ? tValidation(fieldErrors.quantity)
              : undefined
          }
          id="add-item-quantity"
          label={t("quantity")}
        >
          <Input
            defaultValue="1"
            id="add-item-quantity"
            inputMode="decimal"
            name="quantity"
          />
        </Field>
        <Field
          error={
            fieldErrors?.unitPrice
              ? tValidation(fieldErrors.unitPrice)
              : undefined
          }
          hint={t("unitPriceHint")}
          id="add-item-price"
          label={t("unitPrice")}
        >
          <Input
            id="add-item-price"
            inputMode="decimal"
            name="unitPrice"
            placeholder={
              selectedService
                ? formatMoneyInput(selectedService.defaultPriceMinor)
                : undefined
            }
          />
        </Field>
      </div>

      <div className="flex justify-end gap-2">
        <Button onClick={onDone} type="button" variant="secondary">
          {t("cancel")}
        </Button>
        <Button disabled={isPending || !serviceId} type="submit">
          {isPending ? t("adding") : t("add")}
        </Button>
      </div>
    </form>
  );
}

function EditItemRow({
  locale,
  invoiceId,
  item,
  currencyCode,
  balancePaidMinor,
  onDone,
}: {
  locale: Locale;
  invoiceId: string;
  item: InvoiceItem;
  currencyCode: string | null;
  balancePaidMinor: number;
  onDone: () => void;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const tValidation = useTranslations("Invoices.validation");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    updateInvoiceItemAction,
    initialInvoiceActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <tr className="border-b border-slate-100 bg-slate-50/60 last:border-0">
      <td className="px-3 py-3" colSpan={5}>
        <form action={formAction} className="space-y-3">
          <input name="locale" type="hidden" value={locale} />
          <input name="invoiceId" type="hidden" value={invoiceId} />
          <input name="itemId" type="hidden" value={item.id} />

          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="text-sm font-semibold text-slate-900">
              {locale === "ar" ? item.nameAr : item.nameEn}
            </p>
            {balancePaidMinor > 0 ? (
              <span className="text-xs text-slate-500">
                {formatInvoiceMoney(balancePaidMinor, locale, currencyCode)}
              </span>
            ) : null}
          </div>

          {state.status === "error" ? (
            <Alert variant="error">
              {state.errorCode === "validation"
                ? tErrors("validation")
                : tErrors(state.errorCode)}
            </Alert>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              error={
                fieldErrors?.quantity
                  ? tValidation(fieldErrors.quantity)
                  : undefined
              }
              id={`edit-quantity-${item.id}`}
              label={t("quantity")}
            >
              <Input
                defaultValue={formatInvoiceQuantity(
                  item.quantityHundredths,
                  "en",
                )}
                id={`edit-quantity-${item.id}`}
                inputMode="decimal"
                name="quantity"
              />
            </Field>
            <Field
              error={
                fieldErrors?.unitPrice
                  ? tValidation(fieldErrors.unitPrice)
                  : undefined
              }
              id={`edit-price-${item.id}`}
              label={t("unitPrice")}
            >
              <Input
                defaultValue={formatMoneyInput(item.unitPriceMinor)}
                id={`edit-price-${item.id}`}
                inputMode="decimal"
                name="unitPrice"
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2">
            <Button onClick={onDone} size="sm" type="button" variant="ghost">
              {t("cancel")}
            </Button>
            <Button disabled={isPending} size="sm" type="submit">
              {isPending ? t("saving") : t("saveItem")}
            </Button>
          </div>
        </form>
      </td>
    </tr>
  );
}

function RemoveItemForm({
  locale,
  invoiceId,
  item,
  onDone,
}: {
  locale: Locale;
  invoiceId: string;
  item: InvoiceItem;
  onDone: () => void;
}) {
  const t = useTranslations("Invoices.editor");
  const tErrors = useTranslations("Invoices.errors");
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    removeInvoiceItemAction,
    initialInvoiceActionState,
  );

  useEffect(() => {
    if (state.status === "saved") {
      router.refresh();
      onDone();
    }
  }, [state, router, onDone]);

  return (
    <form action={formAction} className="space-y-4">
      <input name="locale" type="hidden" value={locale} />
      <input name="invoiceId" type="hidden" value={invoiceId} />
      <input name="itemId" type="hidden" value={item.id} />

      {state.status === "error" ? (
        <Alert variant="error">{tErrors(state.errorCode)}</Alert>
      ) : null}

      <p className="text-sm leading-6 text-slate-600">
        {t("removeConfirmBody")}
      </p>

      <div className="flex justify-end gap-2">
        <Button onClick={onDone} type="button" variant="secondary">
          {t("cancel")}
        </Button>
        <Button disabled={isPending} type="submit" variant="danger">
          {isPending ? t("saving") : t("remove")}
        </Button>
      </div>
    </form>
  );
}
