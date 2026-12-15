/**
 * Booking reference shown to the customer, e.g. DX-261215-K7M2.
 * It is not stored yet. Phase 4 (database) makes it unique and saved.
 */
const CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O or 1/I/L

export function makeReference(now: Date = new Date()): string {
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const yy = String(istNow.getFullYear()).slice(2);
  const mm = String(istNow.getMonth() + 1).padStart(2, "0");
  const dd = String(istNow.getDate()).padStart(2, "0");
  let code = "";
  for (let i = 0; i < 4; i++) code += CHARS[Math.floor(Math.random() * CHARS.length)];
  return `DX-${yy}${mm}${dd}-${code}`;
}

const REFERENCE_PATTERN = /^DX-\d{6}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/;

/** True for references made by makeReference, ignoring case and spaces. */
export function isValidReference(input: string): boolean {
  return REFERENCE_PATTERN.test(input.trim().toUpperCase().replace(/\s+/g, ""));
}

export function normaliseReference(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
