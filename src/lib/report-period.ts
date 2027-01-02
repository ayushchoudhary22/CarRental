import { formatDateInputValueIST } from "./format";
export function reportPeriod(input: unknown, now = new Date()) {
  const month =
    typeof input === "string" && /^20\d\d-(0[1-9]|1[012])$/.test(input)
      ? input
      : formatDateInputValueIST(now).slice(0, 7);
  const start = new Date(month + "-01T00:00:00+05:30");
  const [year, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(year, m, 1) - 330 * 60000);
  return { month, start, end };
}
