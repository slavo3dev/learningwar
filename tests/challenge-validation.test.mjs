import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "./challengeDomain" && context.parentURL?.endsWith("/lib/challengeValidation.ts")) {
      return nextResolve(new URL("../lib/challengeDomain.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { challengeCreationSchema, challengeGenerationSchema } = await import("../lib/challengeValidation.ts");
const input = {
  idempotencyKey: "0ca554a6-38f5-4fe5-ac16-d5db33201ffb",
  payload: {
    name: "Read", description: "", objective: "Practice", category: "mind",
    start_date: "2024-03-08", duration_days: 9, timezone: "America/New_York",
    goals: [{ name: "Books", target_value: 2, unit: "books" }],
    milestones: [{ name: "Halfway", milestone_date: "2024-03-12", notes: "" }],
    routines: [{
      name: "Read", category: "mind", estimated_minutes: 30, required: true,
      start_date: "2024-03-08", end_date: "2024-03-16",
      frequency: "weekly", weekdays: [0, 2], notes: "",
    }],
  },
};

test("challenge validation accepts presets and custom durations across DST", () => {
  for (const duration of [3, 6, 9, 30, 90, 300, 17]) {
    const payload = {
      ...input.payload, duration_days: duration,
      milestones: [], routines: [],
    };
    assert.equal(challengeCreationSchema.safeParse({ ...input, payload }).success, true);
  }
  assert.equal(challengeCreationSchema.safeParse(input).success, true);
});

test("challenge validation rejects invalid zones, schedules and out-of-range dates", () => {
  for (const payload of [
    { ...input.payload, timezone: "Mars/Olympus" },
    { ...input.payload, start_date: "2024-02-30" },
    { ...input.payload, milestones: [{ name: "Late", milestone_date: "2024-04-01", notes: "" }] },
    { ...input.payload, routines: [{ ...input.payload.routines[0], weekdays: [0, 0] }] },
    { ...input.payload, routines: [{ ...input.payload.routines[0], frequency: "daily" }] },
    { ...input.payload, duration_days: 0 },
  ]) {
    assert.equal(challengeCreationSchema.safeParse({ ...input, payload }).success, false);
  }
});

test("task generation requires a valid bounded window", () => {
  const input = {
    routineId: "0ca554a6-38f5-4fe5-ac16-d5db33201ffb",
    startDate: "2024-01-01",
    endDate: "2024-12-31",
  };
  assert.equal(challengeGenerationSchema.safeParse(input).success, true);
  assert.equal(challengeGenerationSchema.safeParse({ ...input, endDate: "2025-01-01" }).success, false);
  assert.equal(challengeGenerationSchema.safeParse({ ...input, endDate: "2023-12-31" }).success, false);
});

test("an empty goal unit explains what to enter", () => {
  const result = challengeCreationSchema.safeParse({
    ...input, payload: { ...input.payload, goals: [{ name: "Books", target_value: 2, unit: " " }] },
  });
  assert.equal(result.success, false);
  assert.match(result.error.issues[0].message, /unit, such as books or hours/i);
});
