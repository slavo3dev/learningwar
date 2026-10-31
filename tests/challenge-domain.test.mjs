import assert from "node:assert/strict";
import test from "node:test";
import {
  addCalendarDays,
  calculateTaskMetrics,
  challengeEndDate,
  dateInTimeZone,
  elapsedChallengeDays,
  scheduleOccurrences,
} from "../lib/challengeDomain.ts";

test("inclusive challenge dates support presets, custom durations, and leap years", () => {
  for (const duration of [3, 6, 9, 30, 90, 300, 17]) {
    assert.equal(
      elapsedChallengeDays(
        "2024-02-28",
        duration,
        challengeEndDate("2024-02-28", duration),
      ),
      duration,
    );
  }
  assert.equal(addCalendarDays("2024-02-28", 1), "2024-02-29");
  assert.equal(challengeEndDate("2024-02-28", 3), "2024-03-01");
  assert.throws(() => challengeEndDate("2024-02-30", 3), RangeError);
  assert.throws(() => challengeEndDate("2024-01-01", 0), RangeError);
  assert.throws(() => addCalendarDays("9999-12-31", 1), RangeError);
  assert.throws(
    () => addCalendarDays("2024-01-01", Number.MAX_SAFE_INTEGER),
    RangeError,
  );
});

test("time-zone dates and elapsed days handle DST and future or ended challenges", () => {
  assert.equal(
    dateInTimeZone(new Date("2024-03-10T07:30:00Z"), "America/New_York"),
    "2024-03-10",
  );
  assert.equal(
    dateInTimeZone(new Date("2024-11-03T04:30:00Z"), "America/Los_Angeles"),
    "2024-11-02",
  );
  assert.throws(() => dateInTimeZone(new Date(), "not-a-zone"), RangeError);
  assert.equal(elapsedChallengeDays("2024-03-10", 3, "2024-03-09"), 0);
  assert.equal(elapsedChallengeDays("2024-03-10", 3, "2024-03-10"), 1);
  assert.equal(elapsedChallengeDays("2024-03-10", 3, "2024-03-20"), 3);
});

test("daily and weekly schedules have stable occurrence keys across overlapping windows", () => {
  const routine = {
    id: "routine-1",
    lineageId: "lineage-1",
    startDate: "2024-03-08",
    endDate: "2024-03-14",
    recurrence: { frequency: "weekly", weekdays: [0, 2] },
  };
  const expected = [
    {
      routineId: "routine-1",
      lineageId: "lineage-1",
      occurrenceDate: "2024-03-10",
    },
    {
      routineId: "routine-1",
      lineageId: "lineage-1",
      occurrenceDate: "2024-03-12",
    },
  ];
  assert.deepEqual(
    scheduleOccurrences(routine, "2024-03-01", "2024-03-31"),
    expected,
  );
  assert.deepEqual(
    scheduleOccurrences(routine, "2024-03-09", "2024-03-13"),
    expected,
  );
  assert.deepEqual(
    scheduleOccurrences(
      { ...routine, recurrence: { frequency: "daily" } },
      "2024-03-13",
      "2024-03-15",
    ).map((item) => item.occurrenceDate),
    ["2024-03-13", "2024-03-14"],
  );
  assert.throws(
    () =>
      scheduleOccurrences(
        { ...routine, recurrence: { frequency: "weekly", weekdays: [] } },
        "2024-03-01",
        "2024-03-31",
      ),
    RangeError,
  );
  assert.throws(
    () => scheduleOccurrences(routine, "2024-01-01", "2025-01-01"),
    RangeError,
  );
  assert.throws(
    () =>
      scheduleOccurrences(
        {
          ...routine,
          endDate: "2026-01-01",
          recurrence: { frequency: "daily" },
        },
        "2024-03-08",
        "2026-01-01",
      ),
    RangeError,
  );
});

test("adherence excludes future, optional, and planned-rest tasks; partial is not complete", () => {
  const task = {
    assignedDate: "2024-03-10",
    category: "mind",
    required: true,
    estimatedMinutes: 30,
    actualMinutes: null,
  };
  const metrics = calculateTaskMetrics(
    [
      { ...task, status: "completed", actualMinutes: 25 },
      { ...task, status: "partial", actualMinutes: 10 },
      { ...task, status: "skipped" },
      { ...task, status: "planned_rest" },
      { ...task, status: "completed", required: false, actualMinutes: 20 },
      { ...task, status: "pending", assignedDate: "2024-03-11" },
    ],
    "2024-03-10",
  );
  assert.equal(metrics.due, 3);
  assert.equal(metrics.completed, 1);
  assert.equal(metrics.adherence, 1 / 3);
  assert.equal(metrics.plannedMinutes, 120);
  assert.equal(metrics.actualMinutes, 55);
  assert.deepEqual(metrics.byCategory.mind, { due: 3, completed: 1 });
  assert.equal(calculateTaskMetrics([], "2024-03-10").adherence, null);
});
