import type {
  WorkingHours,
  WorkingHoursInput,
} from "../entities/working-hours";

export interface WorkingHoursRepository {
  listAll(): Promise<WorkingHours[]>;
  create(input: WorkingHoursInput): Promise<WorkingHours>;
  update(id: string, input: WorkingHoursInput): Promise<WorkingHours>;
  delete(id: string): Promise<void>;
}
