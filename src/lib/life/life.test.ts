import { describe, expect, it } from "vitest";

import { parseCheckin } from "./checkin-parser";
import { addDays, formatWeekRange, weekStart } from "./dates";

describe("parseCheckin", () => {
  it("reads a full spoken check-in and keeps the rest for the inbox", () => {
    const r = parseCheckin("Slept 7 and a half hours, mood 6, energy low, ran 30 minutes, call mom tomorrow");
    expect(r.values).toEqual({ sleep: 7.5, mood: 6, energy: 3, exercise: 30 });
    expect(r.rest).toEqual(["call mom tomorrow"]);
  });

  it("understands number words and 'out of 10'", () => {
    const r = parseCheckin("I slept six hours. My mood is 8 out of 10. Energy seven");
    expect(r.values.sleep).toBe(6);
    expect(r.values.mood).toBe(7);
    expect(r.values.energy).toBe(7);
    expect(r.rest).toEqual([]);
  });

  it("adds hours and minutes of exercise", () => {
    expect(parseCheckin("gym for 1 hour, walked 20 min").values.exercise).toBe(80);
  });

  it("splits on 'and' only before a new check-in item", () => {
    const r = parseCheckin("buy milk and eggs and mood 4");
    expect(r.values).toEqual({ mood: 4 });
    expect(r.rest).toEqual(["buy milk and eggs"]);
  });

  it("ignores implausible values and plain text", () => {
    expect(parseCheckin("slept 30 hours").values.sleep).toBeUndefined();
    expect(parseCheckin("fix the auth bug").rest).toEqual(["fix the auth bug"]);
  });

  it("clamps scales to 1-9", () => {
    expect(parseCheckin("mood 12").values.mood).toBe(9);
    expect(parseCheckin("energy 0").values.energy).toBe(1);
  });
});

describe("dates", () => {
  it("weeks start on Monday", () => {
    expect(weekStart("2026-12-25")).toBe("2026-12-21"); // Friday → Monday
    expect(weekStart("2026-12-21")).toBe("2026-12-21");
    expect(weekStart("2026-12-27")).toBe("2026-12-21"); // Sunday
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("formats week ranges", () => {
    expect(formatWeekRange("2026-12-21")).toBe("Dec 21 – 27");
    expect(formatWeekRange("2026-12-28")).toBe("Dec 28 – Jan 3");
  });
});

import { summarizeWeek } from "./review";

describe("parseCheckin: and-joined errands", () => {
  it("splits an errand joined with 'and' off a check-in value", () => {
    expect(parseCheckin("slept seven and a half hours, mood 7, ran 30 minutes and call the plumber")).toEqual({
      values: { sleep: 7.5, mood: 7, exercise: 30 },
      rest: ["call the plumber"],
    });
  });
  it("keeps 'an hour and 20 minutes' together", () => {
    expect(parseCheckin("worked out for an hour and 20 minutes").values.exercise).toBe(80);
  });
});

describe("summarizeWeek", () => {
  const base = {
    start: "2026-12-21",
    end: "2026-12-27",
    today: "2026-12-23", // Wednesday: 3 days elapsed
    metrics: [
      { id: "m1", key: "mood" },
      { id: "m2", key: "exercise" },
    ],
  };

  it("counts completions, overdue work, habits and check-ins", () => {
    const s = summarizeWeek({
      ...base,
      tasks: [
        { status: "done", due_date: null, completed_at: "2026-12-22T10:00:00Z", area_id: "health" },
        { status: "done", due_date: null, completed_at: "2026-12-10T10:00:00Z" }, // last week
        { status: "todo", due_date: "2026-12-20", completed_at: null }, // overdue
        { status: "todo", due_date: "2026-12-30", completed_at: null },
      ],
      habits: [{ id: "h1", area_id: "mind" }, { id: "h2" }],
      habitEntries: [
        { habit_id: "h1", date: "2026-12-21", completed: true },
        { habit_id: "h1", date: "2026-12-22", completed: true },
        { habit_id: "h2", date: "2026-12-23", completed: true },
      ],
      entries: [
        { metric_id: "m1", date: "2026-12-21", value: 5 },
        { metric_id: "m1", date: "2026-12-22", value: 8 },
        { metric_id: "m2", date: "2026-12-22", value: 30 },
        { metric_id: "m1", date: "2026-12-14", value: 1 }, // outside
      ],
    });
    expect(s.completed).toBe(1);
    expect(s.overdue).toBe(1);
    expect(s.habitRate).toBe(0.5); // 3 checks / (2 habits × 3 days)
    expect(s.averages).toEqual({ mood: 6.5, exercise: 30 });
    expect(s.totals.exercise).toBe(30);
    expect(s.checkinDays).toBe(2);
    expect(s.activeAreas.sort()).toEqual(["health", "mind"]);
  });

  it("has no habit rate without habits", () => {
    expect(summarizeWeek({ ...base, tasks: [], habits: [], habitEntries: [], entries: [] }).habitRate).toBeNull();
  });
});
