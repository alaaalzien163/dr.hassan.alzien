export const MAX_PATIENT_PHOTO_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_PATIENT_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type PatientPhotoMimeType = (typeof ALLOWED_PATIENT_PHOTO_TYPES)[number];

export type PatientPhotoValidationError =
  | "photo_missing"
  | "photo_too_large"
  | "photo_type_invalid";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) {
    return false;
  }

  return signature.every((value, index) => bytes[index] === value);
}

/** Detects the real image type from the file bytes, not the client claim. */
export function detectPatientPhotoContentType(
  bytes: Uint8Array,
): PatientPhotoMimeType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (startsWith(bytes, PNG_SIGNATURE)) {
    return "image/png";
  }

  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes.length >= 12 &&
    startsWith(bytes.subarray(8), [0x57, 0x45, 0x42, 0x50])
  ) {
    return "image/webp";
  }

  return null;
}

export function validatePatientPhotoUpload(input: {
  size: number;
  declaredType: string;
  bytes: Uint8Array;
}): PatientPhotoMimeType | PatientPhotoValidationError {
  if (input.size <= 0 || input.bytes.length === 0) {
    return "photo_missing";
  }

  if (
    input.size > MAX_PATIENT_PHOTO_SIZE_BYTES ||
    input.bytes.length > MAX_PATIENT_PHOTO_SIZE_BYTES
  ) {
    return "photo_too_large";
  }

  const detected = detectPatientPhotoContentType(input.bytes);

  if (!detected) {
    return "photo_type_invalid";
  }

  if (input.declaredType && input.declaredType !== detected) {
    return "photo_type_invalid";
  }

  return detected;
}

export function patientPhotoExtension(
  type: PatientPhotoMimeType,
): "jpg" | "png" | "webp" {
  switch (type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}
