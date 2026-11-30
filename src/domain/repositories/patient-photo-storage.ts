export interface PatientPhotoUpload {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

/**
 * Private storage for patient photos. Only relative object paths are ever
 * persisted in PostgreSQL; previews always use short-lived signed URLs.
 */
export interface PatientPhotoStorage {
  upload(path: string, file: PatientPhotoUpload): Promise<void>;
  createSignedUrl(path: string, expiresInSeconds: number): Promise<string | null>;
  /** Batch variant used by the list page to avoid one request per row. */
  createSignedUrls(
    paths: readonly string[],
    expiresInSeconds: number,
  ): Promise<ReadonlyMap<string, string>>;
  remove(path: string): Promise<void>;
}
