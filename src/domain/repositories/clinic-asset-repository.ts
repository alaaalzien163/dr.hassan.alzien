export interface ClinicAssetUpload {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

/**
 * Private storage for clinic branding assets. Public URLs are never used:
 * previews are always temporary signed URLs.
 */
export interface ClinicAssetRepository {
  upload(path: string, file: ClinicAssetUpload): Promise<void>;
  /** Returns null when the signed URL cannot be created (missing object, RLS…). */
  createSignedUrl(path: string, expiresInSeconds: number): Promise<string | null>;
  remove(path: string): Promise<void>;
}
