import assert from "node:assert/strict";
import test from "node:test";
import { parseDate, toInputDate, toMonthKey } from "./formatDate.js";

test("ISO timestamps retain their local calendar day and month", () => {
  const previousTimeZone = process.env.TZ;
  process.env.TZ = "Asia/Kolkata";

  try {
    const enteredDate = new Date("2026-03-01T00:00:00");
    const apiTimestamp = enteredDate.toISOString();

    assert.equal(apiTimestamp, "2026-02-28T18:30:00.000Z");
    assert.equal(toInputDate(apiTimestamp), "2026-03-01");
    assert.equal(toMonthKey(apiTimestamp), "2026-03");
  } finally {
    if (previousTimeZone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previousTimeZone;
    }
  }
});

test("invalid calendar date-only strings are rejected", () => {
  assert.equal(parseDate("2026-02-31"), null);
});
