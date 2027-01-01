export const IST_TIMEZONE = "Asia/Kolkata";

export function formatINRPaise(paise: number, options?: { decimals?: boolean }): string {
  const rupees = paise / 100;
  const showDecimals = options?.decimals ?? paise % 100 !== 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

export function formatDateIST(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(d);

  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  return `${day}-${month}-${year}`;
}

export function formatTimeIST(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatDateTimeIST(date: Date | string): string {
  return `${formatDateIST(date)}, ${formatTimeIST(date)} IST`;
}

/**
 * Converts a date ("YYYY-MM-DD" or "DD-MM-YYYY") and 24h time ("HH:mm") in Asia/Kolkata (+05:30)
 * into a UTC Date instance. Returns null when invalid.
 */
export function parseISTDateTime(dateInput: string, timeInput: string): Date | null {
  const trimmedDate = dateInput.trim();
  const trimmedTime = timeInput.trim();

  let isoDate = "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
    isoDate = trimmedDate;
  } else if (/^\d{2}-\d{2}-\d{4}$/.test(trimmedDate)) {
    const [dd, mm, yyyy] = trimmedDate.split("-");
    isoDate = `${yyyy}-${mm}-${dd}`;
  } else {
    return null;
  }

  if (!/^\d{2}:\d{2}$/.test(trimmedTime)) {
    return null;
  }

  const parsed = new Date(`${isoDate}T${trimmedTime}:00+05:30`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  // Verify calendar rollover didn't happen (e.g. Feb 30 rolling into March)
  const verify = formatDateIST(parsed);
  const [expYear, expMonth, expDay] = isoDate.split("-");
  if (verify !== `${expDay}-${expMonth}-${expYear}`) {
    return null;
  }

  return parsed;
}

export function formatDateInputValueIST(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function formatTimeInputValueIST(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "09";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

export function getDefaultBookingDatesIST(): { pickupDate: string; returnDate: string } {
  const nowMs = Date.now();
  return {
    pickupDate: formatDateInputValueIST(new Date(nowMs + 24 * 60 * 60 * 1000)),
    returnDate: formatDateInputValueIST(new Date(nowMs + 48 * 60 * 60 * 1000)),
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
