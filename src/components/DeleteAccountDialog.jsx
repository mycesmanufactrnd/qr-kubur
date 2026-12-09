// @ts-nocheck
import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteMyAccount } from "@/mutations/useGoogleProfileMutations";
import { createPageUrl } from "@/utils/index";
import { translate } from "@/utils/translations";

/**
 * Settings > Edit Profile > Delete Account. Confirms, deletes
 * (useDeleteMyAccount), then shows the result in place; closing it reloads
 * the app on the dashboard, signed out — same as "Sign out of Google".
 * Deleting is also how a user switches an email between Google and Apple
 * sign-in (one account per email).
 */
export default function DeleteAccountDialog({ open, onOpenChange, provider }) {
  const deleteAccount = useDeleteMyAccount();
  const deleted = deleteAccount.isSuccess;

  const leave = () => {
    window.location.href = createPageUrl("UserDashboard");
  };

  const handleOpenChange = (next) => {
    if (deleteAccount.isPending) return;
    if (deleted) {
      leave();
      return;
    }
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-md dark:bg-slate-800">
        {deleted ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{translate("Account deleted")}</AlertDialogTitle>
              <AlertDialogDescription>
                {translate(
                  "Your account has been deleted. You can sign in again at any time; it will be a new account.",
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button
                type="button"
                onClick={leave}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {translate("OK")}
              </Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>{translate("Delete your account?")}</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-2">
                  <p>
                    {translate(
                      "This permanently deletes your account, the details saved with it (name, phone, address, IC number), your saved late family members and the devices registered for notifications. It cannot be undone.",
                    )}
                  </p>
                  <p>
                    {translate(
                      "Your kariah registration and payments stay with the mosque, but you will no longer see them in the app. Contact your mosque if you also want those removed.",
                    )}
                  </p>
                  {provider === "apple.com" && (
                    <p>
                      {translate(
                        "Apple will ask you to confirm once more, to disconnect QubuR from your Apple ID.",
                      )}
                    </p>
                  )}
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={deleteAccount.isPending}
              >
                {translate("Cancel")}
              </Button>
              <Button
                type="button"
                onClick={() => deleteAccount.mutate()}
                disabled={deleteAccount.isPending}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {deleteAccount.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {deleteAccount.isPending ? translate("Deleting...") : translate("Delete Account")}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
