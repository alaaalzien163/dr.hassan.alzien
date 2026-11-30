import type { SupabaseClient } from "@supabase/supabase-js";

import { PatientDataError } from "@/domain/errors/patient-error";
import { isValidPatientPhotoPath } from "@/domain/policies/patient";
import type {
  PatientPhotoStorage,
  PatientPhotoUpload,
} from "@/domain/repositories/patient-photo-storage";

import type { Database } from "@/types/database";

export const PATIENT_PHOTO_BUCKET = "patient-images";

/**
 * Private patient photos. The database only stores the object path; the
 * browser only ever receives short-lived signed URLs. `getPublicUrl()` is
 * never used.
 */
export class SupabasePatientPhotoStorage implements PatientPhotoStorage {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async upload(path: string, file: PatientPhotoUpload): Promise<void> {
    if (!isValidPatientPhotoPath(path)) {
      throw new PatientDataError("invalid_path");
    }

    const { error } = await this.client.storage
      .from(PATIENT_PHOTO_BUCKET)
      .upload(path, file.bytes, {
        contentType: file.contentType,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[patient-images] upload failed", error.name);
      throw new PatientDataError("storage_failed");
    }
  }

  async createSignedUrl(
    path: string,
    expiresInSeconds: number,
  ): Promise<string | null> {
    if (!isValidPatientPhotoPath(path)) {
      return null;
    }

    const { data, error } = await this.client.storage
      .from(PATIENT_PHOTO_BUCKET)
      .createSignedUrl(path, expiresInSeconds);

    if (error) {
      console.error("[patient-images] signed url failed", error.name);
      return null;
    }

    return data?.signedUrl ?? null;
  }

  async createSignedUrls(
    paths: readonly string[],
    expiresInSeconds: number,
  ): Promise<ReadonlyMap<string, string>> {
    const valid = paths.filter(isValidPatientPhotoPath);
    const result = new Map<string, string>();

    if (valid.length === 0) {
      return result;
    }

    const { data, error } = await this.client.storage
      .from(PATIENT_PHOTO_BUCKET)
      .createSignedUrls([...valid], expiresInSeconds);

    if (error) {
      console.error("[patient-images] signed urls failed", error.name);
      return result;
    }

    for (const entry of data ?? []) {
      if (entry.path && entry.signedUrl && !entry.error) {
        result.set(entry.path, entry.signedUrl);
      }
    }

    return result;
  }

  async remove(path: string): Promise<void> {
    if (!isValidPatientPhotoPath(path)) {
      throw new PatientDataError("invalid_path");
    }

    const { error } = await this.client.storage
      .from(PATIENT_PHOTO_BUCKET)
      .remove([path]);

    if (error) {
      console.error("[patient-images] remove failed", error.name);
      throw new PatientDataError("storage_failed");
    }
  }
}
