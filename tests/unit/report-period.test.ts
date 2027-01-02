import { expect, it } from "vitest";
import { reportPeriod } from "../../src/lib/report-period";
it("uses midnight IST across the December rollover", () => {
  const p = reportPeriod("2026-12");
  expect(p.start.toISOString()).toBe("2026-11-30T18:30:00.000Z");
  expect(p.end.toISOString()).toBe("2026-12-31T18:30:00.000Z");
});
it("defaults invalid months to the current Indian calendar month", () => {
  expect(reportPeriod("2026-13", new Date("2026-12-31T20:00:00Z")).month).toBe(
    "2027-01",
  );
});
