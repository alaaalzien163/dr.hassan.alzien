export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

/** PostgreSQL numbering: Sunday = 0 … Saturday = 6. */
export type Weekday = (typeof WEEKDAYS)[number];

export interface WorkingHours {
  readonly id: string;
  readonly weekday: Weekday;
  /** 24-hour `HH:mm`, normalized from the database `time` value. */
  readonly opensAt: string;
  /** 24-hour `HH:mm`, normalized from the database `time` value. */
  readonly closesAt: string;
  readonly createdAt: string;
}

export interface WorkingHoursInput {
  readonly weekday: Weekday;
  readonly opensAt: string;
  readonly closesAt: string;
}
