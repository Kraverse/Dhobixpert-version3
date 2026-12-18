/** Booking references: legacy references use 4 characters; new references use 10. */
const REFERENCE_PATTERN = /^DX-\\d{6}-(?:[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}|[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{10})$/;

/** True for legacy and current booking references, ignoring case and spaces. */
export function isValidReference(input: string): boolean {
  return REFERENCE_PATTERN.test(input.trim().toUpperCase().replace(/\\s+/g, ""));
}

export function normaliseReference(input: string): string {
  return input.trim().toUpperCase().replace(/\\s+/g, "");
}
