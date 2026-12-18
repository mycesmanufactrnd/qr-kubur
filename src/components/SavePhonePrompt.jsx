// @ts-nocheck
// The payer's phone number lives only in the database, on the Google account
// (GoogleUser.phone, encrypted — see memory/60-compliance/pdpa-malaysia.md). It is
// never kept on the device.
//
// useAccountPhone()          → the signed-in account's phone, for pre-filling a form
// useSavePhonePrompt(onGo)   → on submit:
//   - typed phone invalid   → error, stays on the form (nothing is sent)
//   - signed in, new number → "Save to your account?"           → save, then onGo(payload)
//   - not signed in         → "Sign in with Google to save it?" → sign in, save, onGo(payload)
//       sign-in not finished → "Try again" or "Continue to payment"
//   - signed in, but the web Google session is gone → same sign-in step, once
//   - "No", or a failed save → onGo(payload) anyway (saving never blocks the payment)
import { useRef, useState } from "react";
import ConfirmDialog from "@/components/ConfirmDialog";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import { showError } from "@/components/ToastrNotification";
import { translate } from "@/utils/translations";
import { getStoredGoogleUser, isNativeGoogleSignIn } from "@/utils/auth";
import { GOOGLE_SESSION_EXPIRED } from "@/mutations/useDeathCharityMemberMutations";
import { isValidPhone } from "@/utils/contactFormat";
import { useMyGoogleProfile, useSaveMyPhone } from "@/mutations/useGoogleProfileMutations";

const digitsOf = (phone) => String(phone ?? "").replace(/[\s\-()]/g, "");
const samePhone = (a, b) => digitsOf(a) === digitsOf(b);

export function useAccountPhone() {
  const signedIn = !!getStoredGoogleUser()?.id;
  const { data } = useMyGoogleProfile({ enabled: signedIn });
  return { phone: data?.phone ?? null, signedIn };
}

export function useSavePhonePrompt(onContinue) {
  const { phone: accountPhone, signedIn } = useAccountPhone();
  const canSignInHere = !isNativeGoogleSignIn();
  const savePhone = useSaveMyPhone({ signInOnExpiry: canSignInHere });
  const [askOpen, setAskOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [retryOpen, setRetryOpen] = useState(false);
  const [phone, setPhone] = useState("");

  const pending = useRef(null); // { phone, payload }
  const choseYes = useRef(false);
  const loggedIn = useRef(false);
  const reauthTried = useRef(false);
  const continueRef = useRef(onContinue);
  continueRef.current = onContinue;

  const finish = () => {
    const p = pending.current;
    pending.current = null;
    // next tick: run with the page's latest state, after the dialogs have closed
    if (p) setTimeout(() => continueRef.current(p.payload), 0);
  };

  const saveThenFinish = () => {
    const p = pending.current;
    if (!p) return;
    savePhone.mutateAsync(p.phone).then(finish, (err) => {
      if (err?.message === GOOGLE_SESSION_EXPIRED && canSignInHere) {
        if (!reauthTried.current) {
          reauthTried.current = true;
          openSignIn(); // keeps pending: signs in, saves, then continues
          return;
        }
        showError(translate("Your phone number was not saved. Please sign in with Google again."));
      }
      finish();
    });
  };

  const openSignIn = () => {
    loggedIn.current = false;
    setSignInOpen(true);
  };

  /** Returns true when it took over the submit (it continues by itself when it should). */
  const askToSave = (typedPhone, payload) => {
    const p = String(typedPhone ?? "").trim();
    if (!p) return false;
    if (!isValidPhone(p)) {
      showError(translate("Please enter a valid phone number."));
      return true; // stay on the form so the user can fix it
    }
    if (signedIn && samePhone(p, accountPhone)) return false;
    pending.current = { phone: p, payload };
    choseYes.current = false;
    reauthTried.current = false;
    setPhone(p);
    setAskOpen(true);
    return true;
  };

  const prompt = (
    <>
      {/* 1. offer to save */}
      <ConfirmDialog
        isMobile
        open={askOpen}
        onOpenChange={(open) => {
          setAskOpen(open);
          if (open) return;
          if (!choseYes.current) finish();
          else if (signedIn) saveThenFinish();
          else openSignIn();
        }}
        title={translate("Save Phone Number")}
        description={(signedIn
          ? translate("Save {phone} to your account for next time?")
          : translate("Sign in with Google to save {phone} to your account. It will be filled in for you next time.")
        ).replace("{phone}", phone)}
        confirmText={signedIn ? translate("Save") : translate("Sign in & save")}
        cancelText={translate("No")}
        onConfirm={() => {
          choseYes.current = true;
        }}
      />

      {/* 2. Google sign-in */}
      <GoogleSignInDialog
        open={signInOpen}
        onOpenChange={(open) => {
          setSignInOpen(open);
          // a successful sign-in also closes the dialog — let onLoginSuccess run first
          if (!open) {
            setTimeout(() => {
              if (loggedIn.current || !pending.current) return;
              choseYes.current = false;
              setRetryOpen(true);
            }, 0);
          }
        }}
        message={translate("Sign in with Google to save your phone number to your account.")}
        onLoginSuccess={() => {
          loggedIn.current = true;
          saveThenFinish();
        }}
      />

      {/* 3. sign-in didn't finish: try again, or pay without saving */}
      <ConfirmDialog
        isMobile
        open={retryOpen}
        onOpenChange={(open) => {
          setRetryOpen(open);
          if (open) return;
          if (choseYes.current) openSignIn();
          else finish();
        }}
        title={translate("Sign-in not completed")}
        description={translate(
          "Your phone number was not saved. Try signing in again, or continue to payment without saving.",
        )}
        confirmText={translate("Try again")}
        cancelText={translate("Continue to payment")}
        onConfirm={() => {
          choseYes.current = true;
        }}
      />
    </>
  );

  return { askToSave, prompt };
}
