import type { SupabaseClient } from "@supabase/supabase-js";

import { ClinicDataError } from "@/domain/errors/clinic-data-error";
import type {
  ClinicAssetRepository,
  ClinicAssetUpload,
} from "@/domain/repositories/clinic-asset-repository";

import type { Database } from "@/types/database";

const BUCKET = "clinic-assets";

/**
 * Private clinic assets. Objects are only ever exposed through short-lived
 * signed URLs; `getPublicUrl()` is never used.
 */
export class SupabaseClinicAssetRepository
  implements ClinicAssetRepository
{
  constructor(private readonly client: SupabaseClient<Database>) {}

  async upload(path: string, file: ClinicAssetUpload): Promise<void> {
    const { error } = await this.client.storage
      .from(BUCKET)
      .upload(path, file.bytes, {
        contentType: file.contentType,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[clinic-assets] upload failed", error.name);
      throw new ClinicDataError("storage_failed");
    }
  }

  async createSignedUrl(
    path: string,
    expiresInSeconds: number,
  ): Promise<string | null> {
    const { data, error } = await this.client.storage
      .from(BUCKET)
      .createSignedUrl(path, expiresInSeconds);

    if (error || !data?.signedUrl) {
      console.error("[clinic-assets] signed URL failed", error?.name ?? "empty");
      return null;
    }

    return data.signedUrl;
  }

  async remove(path: string): Promise<void> {
    const { error } = await this.client.storage.from(BUCKET).remove([path]);

    if (error) {
      console.error("[clinic-assets] remove failed", error.name);
      throw new ClinicDataError("storage_failed");
    }
  }
}
