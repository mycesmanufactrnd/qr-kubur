// Partial masks for contact details returned by public (reference-number) lookups.
// The person checking a status only needs to recognise their own details, so the
// full phone/email never leaves the server on those endpoints (PDPA).

/** 0123456789 → 012-***6789; +60123456789 → +6012***6789. Too short → all stars. */
export function maskPhone(phone?: string | null): string | null | undefined {
  if (!phone) return phone;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "*".repeat(digits.length || 4);
  const plus = phone.trim().startsWith("+") ? "+" : "";
  // 01X/08X prefixes are 3 digits, other landlines (03, 04…) 2, international 60 + 2
  const head = /^0[18]/.test(digits) ? 3 : digits.startsWith("0") ? 2 : 4;
  const tail = 4;
  const stars = "*".repeat(Math.max(3, digits.length - head - tail));
  const sep = digits.startsWith("0") ? "-" : "";
  return `${plus}${digits.slice(0, head)}${sep}${stars}${digits.slice(-tail)}`;
}

/** nama@gmail.com → na***@gmail.com; ab@x.com → a***@x.com. */
export function maskEmail(email?: string | null): string | null | undefined {
  if (!email) return email;
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  const user = email.slice(0, at);
  const keep = user.length > 3 ? 2 : 1;
  return `${user.slice(0, keep)}***${email.slice(at)}`;
}
