import "server-only";
import { randomInt } from "node:crypto";

const CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Creates a new 10-character cryptographically random booking suffix. */
export function makeSecureReference(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "2-digit", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const date = get("year") + get("month") + get("day");
  let code = "";
  for (let i = 0; i < 10; i++) code += CHARS[randomInt(CHARS.length)];
  return `DX-${date}-${code}`;
}
