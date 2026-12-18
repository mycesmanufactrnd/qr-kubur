// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useMyGoogleProfile,
  useUpdateMyGoogleProfile,
} from "@/mutations/useGoogleProfileMutations";
import { GOOGLE_SESSION_EXPIRED } from "@/mutations/useDeathCharityMemberMutations";
import { formatICNumber } from "@/utils/helpers";
import { translate } from "@/utils/translations";
import { formatMyPhone, isValidPhone } from "@/utils/contactFormat";
import { PhoneValidityHint } from "@/components/forms/ContactInputs";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import { getStoredGoogleUser, isNativeGoogleSignIn } from "@/utils/auth";
import { showError } from "@/components/ToastrNotification";

// Same limits as google.updateMyProfile's zod schema.
const NAME_MAX = 100;
const ADDRESS_MAX = 500;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

const EMPTY_FORM = { name: "", phone: "", address: "", icnumber: "" };

const validators = {
  name: (v) =>
    !v.trim()
      ? "Name is required."
      : v.trim().length > NAME_MAX
        ? "Name must be 100 characters or fewer."
        : null,
  phone: (v) =>
    v.trim() && (!PHONE_PATTERN.test(v.trim()) || !isValidPhone(v))
      ? "Enter a valid phone number (digits, +, - and spaces)."
      : null,
  address: (v) =>
    v.trim().length > ADDRESS_MAX
      ? "Address must be 500 characters or fewer."
      : null,
  icnumber: (v) =>
    v && v.replace(/\D/g, "").length !== 12
      ? "IC number must be 12 digits."
      : null,
};

const inputClass =
  "dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200";

function Field({ id, label, error, hint, children }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-500">
          {translate(error)}
        </p>
      )}
    </div>
  );
}

// The signed-in Google user's own profile (Settings > Account), shared by the
// desktop and mobile settings pages. onSaved(profile) lets the page refresh
// what it shows (name, the "Phone Number" card).
export default function GoogleProfileDialog({ open, onOpenChange, onSaved }) {
  const profileQuery = useMyGoogleProfile({ enabled: open });
  // Web: the page can still show a stored Google user after the browser's Firebase session is gone
  // (getGoogleIdToken -> null), so offer to sign in again right here instead of a dead end.
  // Native signs in through its own plugin flow (Mobile/SettingsPage), not this popup dialog.
  const canSignInHere = !isNativeGoogleSignIn();
  const updateProfile = useUpdateMyGoogleProfile({ signInOnExpiry: canSignInHere });
  const [signInOpen, setSignInOpen] = useState(false);
  // a save that found the session gone: re-sent once after signing in, only to the same account
  const pendingSave = useRef(null); // { input, userId }
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const profile = profileQuery.data;
  const icLocked = !!profile?.icLocked;

  // Fill the form once per opening — a background refetch must not wipe
  // what the user is typing.
  const filledRef = useRef(false);
  useEffect(() => {
    if (!open) {
      filledRef.current = false;
      return;
    }
    if (!profile || filledRef.current) return;
    filledRef.current = true;
    setForm({
      name: profile.name ?? "",
      phone: profile.phone ?? "",
      address: profile.address ?? "",
      icnumber: profile.icnumber ? formatICNumber(profile.icnumber) : "",
    });
    setErrors({});
  }, [open, profile]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // clear a shown error as soon as the input becomes valid
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: validators[key](value) }));
  };

  const validateField = (key) =>
    setErrors((prev) => ({ ...prev, [key]: validators[key](form[key]) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const keys = icLocked ? ["name", "phone", "address"] : Object.keys(validators);
    const nextErrors = Object.fromEntries(keys.map((k) => [k, validators[k](form[k])]));
    setErrors(nextErrors);
    const firstInvalid = keys.find((k) => nextErrors[k]);
    if (firstInvalid) {
      document.getElementById(`profile-${firstInvalid}`)?.focus();
      return;
    }
    const input = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      ...(icLocked ? {} : { icnumber: form.icnumber.replace(/-/g, "") }),
    };
    saveProfile(input, true);
  };

  const saveProfile = (input, mayReauth) =>
    updateProfile.mutate(input, {
      onSuccess: (saved) => {
        onSaved?.(saved);
        onOpenChange(false);
      },
      onError: (err) => {
        if (err?.message !== GOOGLE_SESSION_EXPIRED || !canSignInHere) return;
        if (!mayReauth) {
          showError(translate("Please sign in with Google to continue."));
          return;
        }
        pendingSave.current = { input, userId: getStoredGoogleUser()?.id ?? null };
        setSignInOpen(true);
      },
    });

  const handleSignedIn = (user) => {
    const pending = pendingSave.current;
    pendingSave.current = null;
    // Another Google account was chosen: never write this form (IC, address) to it.
    if (pending && String(user?.id) === String(pending.userId)) saveProfile(pending.input, false);
    else profileQuery.refetch();
  };

  const fieldProps = (key) => ({
    id: `profile-${key}`,
    value: form[key],
    onBlur: () => validateField(key),
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `profile-${key}-error` : undefined,
    disabled: updateProfile.isPending,
  });

  const renderBody = () => {
    if (profileQuery.isLoading) {
      return (
        <div className="space-y-4" aria-busy="true" aria-label={translate("Loading...")}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      );
    }

    if (profileQuery.isError || !profile) {
      const expired = profileQuery.error?.message === GOOGLE_SESSION_EXPIRED;
      return (
        <div className="space-y-3 py-2" role="alert">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {translate(
              expired
                ? "Please sign in with Google to continue."
                : "Could not load your profile.",
            )}
          </p>
          {expired && canSignInHere && (
            <Button type="button" variant="outline" onClick={() => setSignInOpen(true)}>
              {translate("Sign in with Google")}
            </Button>
          )}
          {!expired && (
            <Button
              type="button"
              variant="outline"
              onClick={() => profileQuery.refetch()}
              disabled={profileQuery.isFetching}
            >
              {profileQuery.isFetching && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {translate("Retry")}
            </Button>
          )}
        </div>
      );
    }

    return (
      <form id="google-profile-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field id="profile-name" label={`${translate("Full Name")} *`} error={errors.name}>
          <Input
            {...fieldProps("name")}
            autoComplete="name"
            maxLength={NAME_MAX}
            onChange={(e) => setField("name", e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field
          id="profile-email"
          label={translate("Email")}
          hint={translate("Email comes from your Google account and cannot be changed here.")}
        >
          <Input
            id="profile-email"
            value={profile.email ?? ""}
            readOnly
            aria-describedby="profile-email-hint"
            className={`${inputClass} bg-slate-50 text-slate-500 dark:text-slate-400`}
          />
        </Field>

        <Field id="profile-phone" label={translate("Phone Number")} error={errors.phone}>
          <Input
            {...fieldProps("phone")}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="012-3456789"
            maxLength={16}
            onChange={(e) => setField("phone", formatMyPhone(e.target.value))}
            className={inputClass}
          />
          {!errors.phone && <PhoneValidityHint value={form.phone} />}
        </Field>

        <Field
          id="profile-icnumber"
          label={translate("IC Number")}
          error={icLocked ? null : errors.icnumber}
          hint={
            icLocked && (
              <span className="inline-flex items-start gap-1.5">
                <Lock className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
                {translate("Contact your mosque to change your IC number.")}
              </span>
            )
          }
        >
          <Input
            {...fieldProps("icnumber")}
            inputMode="numeric"
            placeholder="000000-00-0000"
            maxLength={14}
            disabled={icLocked || updateProfile.isPending}
            aria-describedby={
              icLocked
                ? "profile-icnumber-hint"
                : errors.icnumber
                  ? "profile-icnumber-error"
                  : undefined
            }
            onChange={(e) => setField("icnumber", formatICNumber(e.target.value))}
            className={inputClass}
          />
        </Field>

        <Field id="profile-address" label={translate("Address")} error={errors.address}>
          <Textarea
            {...fieldProps("address")}
            rows={3}
            autoComplete="street-address"
            maxLength={ADDRESS_MAX}
            placeholder={translate("Street, Area, City")}
            onChange={(e) => setField("address", e.target.value)}
            className={inputClass}
          />
        </Field>
      </form>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!updateProfile.isPending) onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md dark:bg-slate-800">
        <DialogHeader>
          <DialogTitle>{translate("Edit Profile")}</DialogTitle>
          <DialogDescription>
            {translate("Update the details saved with your Google account.")}
          </DialogDescription>
        </DialogHeader>

        {renderBody()}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={updateProfile.isPending}
          >
            {translate("Cancel")}
          </Button>
          <Button
            type="submit"
            form="google-profile-form"
            disabled={!profile || updateProfile.isPending}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {updateProfile.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {updateProfile.isPending ? translate("Saving...") : translate("Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
      <GoogleSignInDialog
        open={signInOpen}
        onOpenChange={(next) => {
          setSignInOpen(next);
          if (!next) setTimeout(() => { pendingSave.current = null; }, 0);
        }}
        message={translate("Please sign in with Google to continue.")}
        onLoginSuccess={handleSignedIn}
      />
    </Dialog>
  );
}
