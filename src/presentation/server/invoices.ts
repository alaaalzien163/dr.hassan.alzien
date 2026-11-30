import "server-only";

import { cache } from "react";

import { err, ok, type Result } from "@/application/result";
import type { InvoiceDataErrorCode } from "@/domain/errors/invoice-error";
import type {
  InvoiceAppointmentOption,
  InvoiceDetail,
  InvoiceListItem,
  InvoiceListQuery,
  InvoiceServiceOption,
} from "@/domain/entities/invoice";
import type { ClinicSettings } from "@/domain/entities/clinic-settings";
import type {
  Payment,
  PaymentListItem,
  PaymentListQuery,
} from "@/domain/entities/payment";
import { ListInvoicePaymentsUseCase } from "@/application/use-cases/payments/list-invoice-payments.use-case";
import { GetClinicSettingsSnapshotUseCase } from "@/application/use-cases/dashboard/get-clinic-settings-snapshot.use-case";
import { GetInvoiceDetailUseCase } from "@/application/use-cases/invoices/get-invoice-detail.use-case";
import {
  ListInvoiceServiceOptionsUseCase,
  ListPatientAppointmentOptionsUseCase,
} from "@/application/use-cases/invoices/get-invoice-options.use-case";
import { ListInvoicesUseCase } from "@/application/use-cases/invoices/list-invoices.use-case";
import { ListPaymentsUseCase } from "@/application/use-cases/payments/list-payments.use-case";
import { readSupabaseEnv } from "@/infrastructure/config/env";
import { SupabaseClinicSettingsRepository } from "@/infrastructure/clinic/supabase-clinic-settings-repository";
import { SupabaseInvoiceRepository } from "@/infrastructure/invoices/supabase-invoice-repository";
import { SupabasePaymentRepository } from "@/infrastructure/payments/supabase-payment-repository";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";

export type InvoicePageErrorCode = InvoiceDataErrorCode | "configuration";

export async function createInvoiceServices() {
  const client = await createSupabaseServerClient();

  return {
    invoices: new SupabaseInvoiceRepository(client),
    payments: new SupabasePaymentRepository(client),
    settings: new SupabaseClinicSettingsRepository(client),
  };
}

function pageErrorCode(error: {
  readonly type: "validation" | "data";
  readonly code?: InvoiceDataErrorCode;
}): InvoicePageErrorCode {
  return error.type === "data" ? (error.code ?? "unexpected") : "unexpected";
}

export interface InvoicesListPageData {
  readonly items: readonly InvoiceListItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly settings: ClinicSettings | null;
}

export const loadInvoicesListPageData = cache(
  async (
    input: InvoiceListQuery,
  ): Promise<Result<InvoicesListPageData, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const [listResult, settingsResult] = await Promise.all([
        new ListInvoicesUseCase(services.invoices).execute(input),
        new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
      ]);

      if (!listResult.ok) {
        return err(pageErrorCode(listResult.error));
      }

      return ok({
        items: listResult.value.items,
        total: listResult.value.total,
        page: input.page,
        pageSize: input.pageSize,
        settings: settingsResult.ok ? settingsResult.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface InvoiceDetailPageData {
  readonly detail: InvoiceDetail;
  readonly payments: readonly Payment[];
  readonly settings: ClinicSettings | null;
}

export const loadInvoiceDetailPageData = cache(
  async (
    invoiceId: string,
  ): Promise<Result<InvoiceDetailPageData, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const [detailResult, paymentsResult, settingsResult] = await Promise.all([
        new GetInvoiceDetailUseCase(services.invoices).execute(invoiceId),
        new ListInvoicePaymentsUseCase(services.payments).execute(invoiceId),
        new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
      ]);

      if (!detailResult.ok) {
        return err(pageErrorCode(detailResult.error));
      }

      if (!paymentsResult.ok) {
        return err(pageErrorCode(paymentsResult.error));
      }

      return ok({
        detail: detailResult.value,
        payments: paymentsResult.value,
        settings: settingsResult.ok ? settingsResult.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface InvoiceEditorPageData {
  readonly detail: InvoiceDetail;
  readonly services: readonly InvoiceServiceOption[];
  readonly settings: ClinicSettings | null;
}

export const loadInvoiceEditorPageData = cache(
  async (
    invoiceId: string,
  ): Promise<Result<InvoiceEditorPageData, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const [detailResult, serviceOptionsResult, settingsResult] =
        await Promise.all([
          new GetInvoiceDetailUseCase(services.invoices).execute(invoiceId),
          new ListInvoiceServiceOptionsUseCase(services.invoices).execute(),
          new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
        ]);

      if (!detailResult.ok) {
        return err(pageErrorCode(detailResult.error));
      }

      if (!serviceOptionsResult.ok) {
        return err(pageErrorCode(serviceOptionsResult.error));
      }

      return ok({
        detail: detailResult.value,
        services: serviceOptionsResult.value,
        settings: settingsResult.ok ? settingsResult.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export interface InvoiceCreateOptions {
  readonly services: readonly InvoiceServiceOption[];
  readonly settings: ClinicSettings | null;
}

export const loadInvoiceSettings = cache(
  async (): Promise<Result<ClinicSettings | null, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const result = await new GetClinicSettingsSnapshotUseCase(
        services.settings,
      ).execute();

      return result.ok ? ok(result.value) : err("unexpected");
    } catch {
      return err("unexpected");
    }
  },
);

export const loadInvoiceCreateOptions = cache(
  async (): Promise<Result<InvoiceCreateOptions, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const [serviceOptionsResult, settingsResult] = await Promise.all([
        new ListInvoiceServiceOptionsUseCase(services.invoices).execute(),
        new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
      ]);

      if (!serviceOptionsResult.ok) {
        return err(pageErrorCode(serviceOptionsResult.error));
      }

      return ok({
        services: serviceOptionsResult.value,
        settings: settingsResult.ok ? settingsResult.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);

export const loadInvoiceAppointmentOptions = cache(
  async (
    patientId: string,
  ): Promise<Result<InvoiceAppointmentOption[], InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const result = await new ListPatientAppointmentOptionsUseCase(
        services.invoices,
      ).execute(patientId);

      return result.ok ? ok(result.value) : err(pageErrorCode(result.error));
    } catch {
      return err("unexpected");
    }
  },
);

export interface PaymentsListPageData {
  readonly items: readonly PaymentListItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly settings: ClinicSettings | null;
}

export const loadPaymentsListPageData = cache(
  async (
    input: PaymentListQuery,
  ): Promise<Result<PaymentsListPageData, InvoicePageErrorCode>> => {
    if (!readSupabaseEnv()) {
      return err("configuration");
    }

    try {
      const services = await createInvoiceServices();
      const [listResult, settingsResult] = await Promise.all([
        new ListPaymentsUseCase(services.payments).execute(input),
        new GetClinicSettingsSnapshotUseCase(services.settings).execute(),
      ]);

      if (!listResult.ok) {
        return err(pageErrorCode(listResult.error));
      }

      return ok({
        items: listResult.value.items,
        total: listResult.value.total,
        page: input.page,
        pageSize: input.pageSize,
        settings: settingsResult.ok ? settingsResult.value : null,
      });
    } catch {
      return err("unexpected");
    }
  },
);
