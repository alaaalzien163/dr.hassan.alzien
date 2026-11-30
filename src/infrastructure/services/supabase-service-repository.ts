import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Service,
  ServiceInput,
  ServiceListQuery,
  ServiceListResult,
} from "@/domain/entities/service";
import { ServiceDataError } from "@/domain/errors/service-error";
import {
  formatServicePriceInput,
  sanitizeServiceSearch,
} from "@/domain/policies/service";
import type { ServiceRepository } from "@/domain/repositories/service-repository";

import type { Database } from "@/types/database";

import { toServiceDataError } from "./supabase-service-error";
import { toService, toServiceListItem, type ServiceRowLike } from "./supabase-service-mappers";

const SERVICE_COLUMNS =
  "id,name_ar,name_en,description_ar,description_en,default_price,is_active,created_at,updated_at";

const SERVICE_LIST_COLUMNS =
  "id,name_ar,name_en,description_ar,description_en,default_price,is_active,updated_at";

/** `numeric` accepts a decimal string, so no float ever reaches the wire. */
function priceToStorage(minor: number): string {
  return formatServicePriceInput(minor);
}

export class SupabaseServiceRepository implements ServiceRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async list(query: ServiceListQuery): Promise<ServiceListResult> {
    const from = (query.page - 1) * query.pageSize;
    const to = from + query.pageSize - 1;

    let request = this.client
      .from("services")
      .select(SERVICE_LIST_COLUMNS, { count: "exact" });

    if (query.status === "active") {
      request = request.eq("is_active", true);
    } else if (query.status === "inactive") {
      request = request.eq("is_active", false);
    }

    const term = query.search ? sanitizeServiceSearch(query.search) : "";

    if (term) {
      request = request.or(
        `name_ar.ilike.%${term}%,name_en.ilike.%${term}%`,
      );
    }

    const { data, error, count } = await request
      .order("is_active", { ascending: false })
      .order("name_ar", { ascending: true })
      .order("id", { ascending: true })
      .range(from, to);

    if (error) {
      throw toServiceDataError(error, "services/list");
    }

    return {
      items: (data ?? []).map((row) =>
        toServiceListItem(row as unknown as ServiceRowLike),
      ),
      total: count ?? 0,
    };
  }

  async countActive(): Promise<number> {
    const { count, error } = await this.client
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);

    if (error) {
      throw toServiceDataError(error, "services/count-active");
    }

    return count ?? 0;
  }

  async findById(id: string): Promise<Service | null> {
    const { data, error } = await this.client
      .from("services")
      .select(SERVICE_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw toServiceDataError(error, "services/find-by-id");
    }

    return data ? toService(data as unknown as ServiceRowLike) : null;
  }

  async create(input: ServiceInput): Promise<Service> {
    const { data, error } = await this.client
      .from("services")
      .insert({
        name_ar: input.nameAr,
        name_en: input.nameEn,
        description_ar: input.descriptionAr,
        description_en: input.descriptionEn,
        default_price: priceToStorage(input.defaultPriceMinor),
        is_active: input.isActive,
      })
      .select(SERVICE_COLUMNS)
      .single();

    if (error) {
      throw toServiceDataError(error, "services/create");
    }

    return toService(data as unknown as ServiceRowLike);
  }

  /**
   * Optimistic concurrency: the update only matches while `updated_at` is still
   * the value the editor loaded. Zero matched rows means someone else saved
   * first, which is reported as `conflict` instead of overwriting silently.
   */
  async update(
    id: string,
    input: ServiceInput,
    expectedUpdatedAt: string,
  ): Promise<Service> {
    const update: Database["public"]["Tables"]["services"]["Update"] = {
      name_ar: input.nameAr,
      name_en: input.nameEn,
      description_ar: input.descriptionAr,
      description_en: input.descriptionEn,
      default_price: priceToStorage(input.defaultPriceMinor),
      is_active: input.isActive,
    };

    const { data, error } = await this.client
      .from("services")
      .update(update)
      .eq("id", id)
      .eq("updated_at", expectedUpdatedAt)
      .select(SERVICE_COLUMNS)
      .maybeSingle();

    if (error) {
      throw toServiceDataError(error, "services/update");
    }

    if (!data) {
      throw new ServiceDataError("conflict");
    }

    return toService(data as unknown as ServiceRowLike);
  }

  async setActive(id: string, isActive: boolean): Promise<Service> {
    const { data, error } = await this.client
      .from("services")
      .update({ is_active: isActive })
      .eq("id", id)
      .select(SERVICE_COLUMNS)
      .maybeSingle();

    if (error) {
      throw toServiceDataError(error, "services/set-active");
    }

    if (!data) {
      throw new ServiceDataError("not_found");
    }

    return toService(data as unknown as ServiceRowLike);
  }
}
