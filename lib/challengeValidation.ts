import { z } from "zod";
import { challengeEndDate } from "./challengeDomain";

const category = z.enum(["mind", "discipline", "body", "hybrid"]);
const date = z.iso.date();
const name = z.string().trim().min(1).max(200);
const notes = z.string().max(5000);
const minutes = z.number().int().min(0).max(2147483647);
const id = z.uuid();

const timeZone = z.string().max(200).refine((value) => {
  if (value !== "UTC" && !value.includes("/")) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}, "Select a valid IANA time zone.");

export const challengeCreationSchema = z.object({
  idempotencyKey: id,
  payload: z.object({
    name,
    description: notes,
    objective: z.string().trim().min(1).max(1000),
    category,
    start_date: date,
    duration_days: z.number().int().min(1).max(3652059),
    timezone: timeZone,
    goals: z.array(z.object({
      name, target_value: z.number().finite(), unit: z.string().trim().min(1, "Enter a unit, such as books or hours.").max(100),
    })).max(100),
    milestones: z.array(z.object({
      name, milestone_date: date, notes,
    })).max(100),
    routines: z.array(z.object({
      name, category, estimated_minutes: minutes, required: z.boolean(),
      start_date: date, end_date: date, frequency: z.enum(["daily", "weekly"]),
      weekdays: z.array(z.number().int().min(0).max(6)).max(7), notes,
    })).max(100),
  }).superRefine((payload, context) => {
    let end: string;
    try {
      end = challengeEndDate(payload.start_date, payload.duration_days);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      context.addIssue({ code: "custom", message: "Challenge dates are outside the supported range." });
      return;
    }
    for (const [index, milestone] of payload.milestones.entries()) {
      if (milestone.milestone_date < payload.start_date || milestone.milestone_date > end) {
        context.addIssue({ code: "custom", path: ["milestones", index, "milestone_date"], message: "Milestone must be within the challenge." });
      }
    }
    for (const [index, routine] of payload.routines.entries()) {
      if (routine.start_date < payload.start_date || routine.end_date > end || routine.start_date > routine.end_date) {
        context.addIssue({ code: "custom", path: ["routines", index], message: "Routine dates must be within the challenge." });
      }
      if (new Set(routine.weekdays).size !== routine.weekdays.length ||
        (routine.frequency === "daily" && routine.weekdays.length !== 0) ||
        (routine.frequency === "weekly" && routine.weekdays.length === 0)) {
        context.addIssue({ code: "custom", path: ["routines", index, "weekdays"], message: "Choose unique weekdays for a weekly routine only." });
      }
    }
  }),
});

export const challengeStatusSchema = z.object({
  challengeId: id,
  idempotencyKey: id,
  status: z.enum(["draft", "scheduled", "active", "paused", "completed", "archived"]),
});

export const challengeGenerationSchema = z.object({
  routineId: id,
  startDate: date,
  endDate: date,
}).superRefine((value, context) => {
  const start = Date.parse(`${value.startDate}T00:00:00Z`);
  const end = Date.parse(`${value.endDate}T00:00:00Z`);
  if (end < start || end - start > 365 * 86400000) {
    context.addIssue({ code: "custom", message: "Generate tasks in a window of at most 366 days." });
  }
});

export const challengeTaskSchema = z.object({
  taskId: id,
  idempotencyKey: id,
  status: z.enum(["pending", "completed", "partial", "skipped", "rescheduled", "planned_rest"]),
  assignedDate: date,
  actualMinutes: minutes.nullable(),
});
