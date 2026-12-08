// @ts-nocheck
// Masked phone / email inputs with a live "valid / invalid" line under them.
// TextInputForm (isPhone / isEmail) uses the same mask and hint; use these for plain,
// non-react-hook-form inputs (value + onChange(newValue)).
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { translate } from "@/utils/translations";
import { formatEmail, formatMyPhone, isValidEmail, isValidPhone } from "@/utils/contactFormat";

function ValidityHint({ ok, okText, badText }) {
  return (
    <p
      aria-live="polite"
      className={`mt-1 flex items-center gap-1 text-xs ${
        ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"
      }`}
    >
      {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
      {ok ? okText : badText}
    </p>
  );
}

export function PhoneValidityHint({ value }) {
  if (!String(value ?? "").trim()) return null;
  return (
    <ValidityHint
      ok={isValidPhone(value)}
      okText={translate("Valid phone number")}
      badText={translate("Invalid phone number. Example: 012-3456789")}
    />
  );
}

export function EmailValidityHint({ value }) {
  if (!String(value ?? "").trim()) return null;
  return (
    <ValidityHint
      ok={isValidEmail(value)}
      okText={translate("Valid email")}
      badText={translate("Invalid email. Example: nama@gmail.com")}
    />
  );
}

/** Phone field: digits + Malaysian dash mask, phone keypad on mobile. */
export function PhoneInput({ value, onChange, className, placeholder, ...rest }) {
  return (
    <div>
      <Input
        {...rest}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={16}
        value={value ?? ""}
        placeholder={placeholder ?? "012-3456789"}
        onChange={(e) => onChange(formatMyPhone(e.target.value))}
        className={className}
      />
      <PhoneValidityHint value={value} />
    </div>
  );
}

/** Email field: no spaces, email keyboard, no auto-capitalising on mobile. */
export function EmailInput({ value, onChange, className, placeholder, ...rest }) {
  return (
    <div>
      <Input
        {...rest}
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(formatEmail(e.target.value))}
        className={className}
      />
      <EmailValidityHint value={value} />
    </div>
  );
}
