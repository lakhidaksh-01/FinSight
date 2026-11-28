import { getMonthRangeInTimeZone } from "../utils/dateUtils.js";
import { parseQueryDate } from "../utils/transactionQuery.js";

describe("timezone-aware financial dates", () => {
  test("month summary boundaries use the supplied account timezone", () => {
    const range = getMonthRangeInTimeZone(
      new Date("2026-03-01T00:00:00.000Z"),
      "Asia/Kolkata"
    );

    expect(range.startDate.toISOString()).toBe("2026-02-28T18:30:00.000Z");
    expect(range.endDate.toISOString()).toBe("2026-03-31T18:30:00.000Z");
  });

  test("date-only API query bounds are timezone independent", () => {
    expect(parseQueryDate("2026-03-01").toISOString()).toBe(
      "2026-03-01T00:00:00.000Z"
    );
    expect(parseQueryDate("2026-03-01", { endOfDay: true }).toISOString()).toBe(
      "2026-03-01T23:59:59.999Z"
    );
  });
});
