/**
 * Pickup days. Change CLOSED_WEEKDAY or DAYS_OFFERED here only.
 * 0 = Sunday ... 6 = Saturday. Assumed closed on Sundays; confirm with the business.
 */
export const CLOSED_WEEKDAY = 0;
export const DAYS_OFFERED = 6;

export type PickupDay = { iso: string; label: string };

/** Next pickup days in India time, starting tomorrow, skipping the closed weekday. */
export function upcomingPickupDays(now: Date = new Date()): PickupDay[] {
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const days: PickupDay[] = [];
  const cursor = new Date(istNow.getFullYear(), istNow.getMonth(), istNow.getDate());
  while (days.length < DAYS_OFFERED) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor.getDay() === CLOSED_WEEKDAY) continue;
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    const label = cursor.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
    days.push({ iso, label });
  }
  return days;
}

/** "2026-12-15" -> "Tuesday, 15 Dec" */
export function formatPickupDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
}
