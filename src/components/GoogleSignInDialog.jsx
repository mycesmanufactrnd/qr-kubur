// @ts-nocheck
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { translate } from "@/utils/translations";
import { useLoginGoogle } from "@/utils/auth";
import SignInButtons from "@/components/SignInButtons";

/**
 * Reusable "sign in" dialog gate (Google, and Apple when enabled — see
 * SignInButtons). The caller decides what happens on success (onLoginSuccess
 * receives the freshly authenticated user) — this component only handles the
 * dialog UI and sign-in flow.
 */
export default function GoogleSignInDialog({
  open,
  onOpenChange,
  message,
  onLoginSuccess,
}) {
  const { login, loading: loggingIn, error: loginError } = useLoginGoogle({
    redirectOnSuccess: false,
    onLoginSuccess: (user) => {
      onOpenChange(false);
      onLoginSuccess?.(user);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm dark:bg-slate-800">
        <DialogHeader>
          <DialogTitle>{translate("Sign in required")}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-500 dark:text-slate-400">{message}</p>
        <SignInButtons login={login} loggingIn={loggingIn} loginError={loginError} />
      </DialogContent>
    </Dialog>
  );
}
