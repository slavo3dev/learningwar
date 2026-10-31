export type DevelopmentCategory = "mind" | "discipline" | "body" | "hybrid";

export type ChallengeStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "paused"
  | "completed"
  | "archived";

export type TaskStatus =
  | "pending"
  | "completed"
  | "partial"
  | "skipped"
  | "rescheduled"
  | "planned_rest";

export type Recurrence =
  | { frequency: "daily" }
  | { frequency: "weekly"; weekdays: number[] };

export type RoutineSchedule = {
  id: string;
  lineageId: string;
  startDate: string;
  endDate: string;
  recurrence: Recurrence;
};

export type ScheduledOccurrence = {
  routineId: string;
  lineageId: string;
  occurrenceDate: string;
};

export type TaskForMetrics = {
  assignedDate: string;
  category: DevelopmentCategory;
  required: boolean;
  status: TaskStatus;
  estimatedMinutes: number;
  actualMinutes: number | null;
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(date: string): Date {
  const match = DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Invalid calendar date: ${date}`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(0);
  parsed.setUTCHours(0, 0, 0, 0);
  parsed.setUTCFullYear(year, month - 1, day);
  if (
    year < 1 ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new RangeError(`Invalid calendar date: ${date}`);
  }
  return parsed;
}

function formatDate(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("Calendar date is outside the supported range");
  }
  const year = date.getUTCFullYear();
  if (year < 1 || year > 9999) {
    throw new RangeError("Calendar date is outside the supported range");
  }
  return `${String(year).padStart(4, "0")}-${String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function addCalendarDays(date: string, days: number): string {
  if (!Number.isSafeInteger(days)) {
    throw new RangeError("Days must be a safe integer");
  }
  const parsed = parseDate(date);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return formatDate(parsed);
}

export function challengeEndDate(
  startDate: string,
  durationDays: number,
): string {
  if (!Number.isSafeInteger(durationDays) || durationDays < 1) {
    throw new RangeError("Challenge duration must be a positive whole number");
  }
  return addCalendarDays(startDate, durationDays - 1);
}

export function dateInTimeZone(instant: Date, timeZone: string): string {
  if (Number.isNaN(instant.getTime())) {
    throw new RangeError("Invalid instant");
  }
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    calendar: "gregory",
    numberingSystem: "latn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(instant);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new RangeError("Unable to determine local calendar date");
  }
  const result = `${year.padStart(4, "0")}-${month}-${day}`;
  parseDate(result);
  return result;
}

export function elapsedChallengeDays(
  startDate: string,
  durationDays: number,
  today: string,
): number {
  const start = parseDate(startDate);
  const current = parseDate(today);
  challengeEndDate(startDate, durationDays);
  const elapsed =
    Math.floor((current.getTime() - start.getTime()) / DAY_MS) + 1;
  return Math.max(0, Math.min(durationDays, elapsed));
}

export function scheduleOccurrences(
  routine: RoutineSchedule,
  windowStart: string,
  windowEnd: string,
): ScheduledOccurrence[] {
  const start = parseDate(routine.startDate);
  const end = parseDate(routine.endDate);
  const from = parseDate(windowStart);
  const to = parseDate(windowEnd);
  if (!routine.id.trim()) throw new RangeError("Routine ID is required");
  if (!routine.lineageId.trim())
    throw new RangeError("Routine lineage ID is required");
  if (start > end || from > to) {
    throw new RangeError("Start date must not be after end date");
  }
  if (routine.recurrence.frequency === "weekly") {
    const { weekdays } = routine.recurrence;
    if (
      weekdays.length === 0 ||
      weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
      new Set(weekdays).size !== weekdays.length
    ) {
      throw new RangeError(
        "Weekly recurrence requires unique weekdays from 0 to 6",
      );
    }
  }

  const first = Math.max(start.getTime(), from.getTime());
  const last = Math.min(end.getTime(), to.getTime());
  if (last >= first && (last - first) / DAY_MS + 1 > 366) {
    throw new RangeError("Generate occurrences in windows of at most 366 days");
  }
  const occurrences: ScheduledOccurrence[] = [];
  for (let time = first; time <= last; time += DAY_MS) {
    const date = new Date(time);
    if (
      routine.recurrence.frequency === "daily" ||
      routine.recurrence.weekdays.includes(date.getUTCDay())
    ) {
      occurrences.push({
        routineId: routine.id,
        lineageId: routine.lineageId,
        occurrenceDate: formatDate(date),
      });
    }
  }
  return occurrences;
}

export function calculateTaskMetrics(tasks: TaskForMetrics[], today: string) {
  parseDate(today);
  const byCategory: Record<
    DevelopmentCategory,
    { due: number; completed: number }
  > = {
    mind: { due: 0, completed: 0 },
    discipline: { due: 0, completed: 0 },
    body: { due: 0, completed: 0 },
    hybrid: { due: 0, completed: 0 },
  };
  let due = 0;
  let completed = 0;
  let plannedMinutes = 0;
  let actualMinutes = 0;

  for (const task of tasks) {
    parseDate(task.assignedDate);
    if (
      !Number.isFinite(task.estimatedMinutes) ||
      task.estimatedMinutes < 0 ||
      (task.actualMinutes !== null &&
        (!Number.isFinite(task.actualMinutes) || task.actualMinutes < 0))
    ) {
      throw new RangeError("Task minutes must be non-negative");
    }
    if (task.assignedDate > today) continue;
    if (task.status !== "planned_rest") {
      plannedMinutes += task.estimatedMinutes;
    }
    actualMinutes += task.actualMinutes ?? 0;
    if (!task.required || task.status === "planned_rest") continue;
    due++;
    byCategory[task.category].due++;
    if (task.status === "completed") {
      completed++;
      byCategory[task.category].completed++;
    }
  }
  return {
    due,
    completed,
    adherence: due === 0 ? null : completed / due,
    plannedMinutes,
    actualMinutes,
    byCategory,
  };
}
