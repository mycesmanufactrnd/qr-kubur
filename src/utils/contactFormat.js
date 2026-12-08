// Phone and email input masks + validity, shared by every user-facing form
// (TextInputForm isPhone/isEmail, components/forms/ContactInputs.jsx, the profile dialog).

/**
 * Malaysian phone mask, as the user types: digits only, with a dash after the prefix
 * where Malaysian numbers carry one —
 *   mobile 01X      → 012-3456789, 011-23456789
 *   Sabah/Sarawak   → 088-123456
 *   other landlines → 03-12345678, 04-1234567
 * International numbers (+… or 60…) keep their digits and no dash.
 */
export function formatMyPhone(value) {
  const raw = String(value ?? "");
  const plus = raw.trim().startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (plus || digits.startsWith("60")) return `${plus ? "+" : ""}${digits.slice(0, 15)}`;
  if (!digits.startsWith("0")) return digits.slice(0, 11);
  // Malaysian lengths: 011 mobiles 11 digits, other mobiles and 03 numbers 10, other landlines 9
  const max = digits.startsWith("011") ? 11 : digits.startsWith("01") || digits.startsWith("03") ? 10 : 9;
  digits = digits.slice(0, max);
  const prefix = digits.startsWith("01") || digits.startsWith("08") ? 3 : 2;
  return digits.length > prefix ? `${digits.slice(0, prefix)}-${digits.slice(prefix)}` : digits;
}

/**
 * Same rule as the server: characters the account accepts, and a number Billplz accepts
 * once a Malaysian local number gets its 60 country code (10–15 digits).
 * Empty counts as valid — whether a phone is required is up to each form.
 */
export function isValidPhone(phone) {
  const raw = String(phone ?? "").trim();
  if (!raw) return true;
  if (!/^[0-9+\-\s()]+$/.test(raw)) return false;
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = `6${digits}`;
  else if (/^1\d{8,9}$/.test(digits)) digits = `60${digits}`;
  return /^\d{10,15}$/.test(digits);
}

/** Email mask: no spaces (pasted addresses often carry one). */
export const formatEmail = (value) => String(value ?? "").replace(/\s+/g, "");

/** Same pattern as utils/validations (type "email"). Empty counts as valid. */
export function isValidEmail(email) {
  const value = String(email ?? "").trim();
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
