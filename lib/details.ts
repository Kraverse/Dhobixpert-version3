import { SITE } from "./site";

export type Details = {
  name: string;
  phone: string;
  address: string;
  pin: string;
  note: string;
};

export const EMPTY_DETAILS: Details = { name: "", phone: "", address: "", pin: "", note: "" };

export type DetailErrors = Partial<Record<keyof Details, string>>;

/**
 * Returns the 10-digit Indian mobile number, or the raw digits if it is not valid.
 * Only a full 12-digit "91XXXXXXXXXX" form has its country code removed, so a
 * number that starts with 91 (like 9172735664) is kept whole.
 */
export function normaliseMobile(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return digits;
}

/** Checks the form. Returns an empty object when everything is valid. */
export function validateDetails(d: Details): DetailErrors {
  const errors: DetailErrors = {};
  if (d.name.trim().length < 2) errors.name = "Please enter your name.";
  // Indian mobile numbers: 10 digits, starting 6 to 9, shown after the fixed +91.
  if (!/^[6-9]\d{9}$/.test(normaliseMobile(d.phone))) errors.phone = "Enter a 10-digit mobile number.";
  if (d.address.trim().length < 10) errors.address = "Enter your flat, building and street.";
  if (!/^\d{6}$/.test(d.pin.trim())) errors.pin = "Enter a 6-digit PIN code.";
  else if (!SITE.pinCodes.includes(d.pin.trim())) {
    errors.pin = `We only pick up in ${SITE.areaName} (PIN ${SITE.pinCodes.join(", ")}) for now.`;
  }
  return errors;
}
