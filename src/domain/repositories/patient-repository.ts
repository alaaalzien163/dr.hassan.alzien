import type {
  PatientAppointment,
  PatientDuplicateCandidate,
  PatientInput,
  PatientInvoice,
  PatientListQuery,
  PatientListResult,
  Patient,
} from "@/domain/entities/patient";

export interface PatientEditablePatch {
  fullName?: string;
  phone?: string;
  email?: string | null;
  dateOfBirth?: string | null;
  gender?: PatientInput["gender"];
  address?: string | null;
  notes?: string | null;
  updatedAt?: string;
}

export interface PatientDuplicateQuery {
  readonly fullName: string;
  readonly phone: string;
  readonly excludeId?: string;
}

/**
 * Patient persistence contract. Implementations must rely on the authenticated
 * session and RLS; no user identifier is ever supplied by the browser.
 */
export interface PatientRepository {
  list(query: PatientListQuery): Promise<PatientListResult>;
  /** Cheap head-count used for the "active patients" total. */
  countActive(): Promise<number>;
  findById(id: string): Promise<Patient | null>;
  findPossibleDuplicates(
    query: PatientDuplicateQuery,
  ): Promise<PatientDuplicateCandidate[]>;
  create(input: PatientInput): Promise<Patient>;
  update(id: string, patch: PatientEditablePatch): Promise<Patient>;
  setArchivedAt(id: string, archivedAt: string | null): Promise<Patient>;
  setPhotoPath(id: string, photoPath: string | null): Promise<Patient>;
  listAppointments(
    patientId: string,
    limit: number,
  ): Promise<PatientAppointment[]>;
  listInvoices(patientId: string, limit: number): Promise<PatientInvoice[]>;
}
