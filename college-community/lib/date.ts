/**
 * Returns today's calendar date in India Standard Time (Asia/Kolkata)
 * formatted as YYYY-MM-DD (using the en-CA locale).
 */
export function getTodayISTDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

/**
 * Normalizes a date string (YYYY-MM-DD or ISO timestamp) to YYYY-MM-DD
 * and verifies that it represents a valid calendar date.
 */
export function normalizeOverrideDate(rawDate: string): string | null {
  const normalized = rawDate.trim().split("T")[0];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return null;
  }
  const parsed = new Date(`${normalized}T00:00:00.000Z`);
  if (isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(normalized)) {
    return null;
  }
  return normalized;
}
