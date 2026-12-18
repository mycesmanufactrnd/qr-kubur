import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { trpcClient } from '@/utils/trpc';
import { getGoogleIdToken, getStoredGoogleUser, setStoredGoogleAuth } from '@/utils/auth';
import { showError, showSuccess } from '@/components/ToastrNotification';
import { translate } from '@/utils/translations';
import { GOOGLE_SESSION_EXPIRED } from '@/mutations/useDeathCharityMemberMutations';

const MY_PROFILE_QUERY_KEY = ['google', 'getMyProfile'];

export type GoogleProfileInput = {
  name: string;
  phone: string;
  // omitted = leave unchanged (the server treats an absent field as no change)
  address?: string;
  // omitted while the IC is locked (account linked to a kariah registration)
  icnumber?: string;
};

// The signed-in Google user's own profile (name, phone, address, IC, icLocked).
// getMyProfile is a tRPC mutation (token in the POST body, not the URL),
// wrapped in useQuery for caching. Never cached in localStorage.
export function useMyGoogleProfile(options?: { enabled?: boolean }) {
  const googleUserId = getStoredGoogleUser()?.id ?? null;
  return useQuery({
    queryKey: [...MY_PROFILE_QUERY_KEY, googleUserId],
    enabled: (options?.enabled ?? true) && !!googleUserId,
    staleTime: 0,
    refetchOnMount: true,
    retry: false,
    queryFn: async () => {
      const googleIdToken = await getGoogleIdToken();
      if (!googleIdToken) throw new Error(GOOGLE_SESSION_EXPIRED);
      return trpcClient.google.getMyProfile.mutate({ googleIdToken });
    },
  });
}

// signInOnExpiry: the caller opens the Google sign-in itself when the session
// is gone (web), so the "please sign in" toast is not shown.
export function useUpdateMyGoogleProfile(options?: { signInOnExpiry?: boolean }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: GoogleProfileInput) => {
      const googleIdToken = await getGoogleIdToken();
      if (!googleIdToken) throw new Error(GOOGLE_SESSION_EXPIRED);
      return trpcClient.google.updateMyProfile.mutate({ googleIdToken, ...input });
    },
    onSuccess: (profile) => {
      const stored = getStoredGoogleUser();
      queryClient.setQueryData([...MY_PROFILE_QUERY_KEY, stored?.id ?? null], profile);
      // The stored Google user keeps only profile fields — name is one of
      // them; phone/address/IC never go there.
      if (stored) setStoredGoogleAuth({ ...stored, name: profile.name });
      // The phone lives only in the database (GoogleUser.phone, encrypted); the
      // payment forms read it back with useMyGoogleProfile. No copy on the device.
      showSuccess('Profile updated.');
    },
    onError: (err: any) => {
      const expired = err?.message === GOOGLE_SESSION_EXPIRED;
      if (expired && options?.signInOnExpiry) return;
      showError(expired ? 'Please sign in with Google to continue.' : err?.message || 'Operation failed');
    },
  });
}

// tRPC input errors arrive as a JSON list ([{ message, path }]); show its first message.
const readableError = (message?: string) => {
  try {
    const parsed = JSON.parse(message ?? "");
    if (Array.isArray(parsed) && parsed[0]?.message) return parsed[0].message;
  } catch {
    /* not JSON — use as is */
  }
  return message || 'Operation failed';
};

// Save just the phone number to the signed-in account (the payment forms'
// "save phone" prompt). The server needs the name on every update, so the
// current name is read first; address and IC are left unchanged.
export function useSaveMyPhone(options?: { signInOnExpiry?: boolean }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (phone: string) => {
      const googleIdToken = await getGoogleIdToken();
      if (!googleIdToken) throw new Error(GOOGLE_SESSION_EXPIRED);
      const current = await trpcClient.google.getMyProfile.mutate({ googleIdToken });
      const name = current.name || getStoredGoogleUser()?.name || '';
      return trpcClient.google.updateMyProfile.mutate({ googleIdToken, name, phone });
    },
    onSuccess: (profile) => {
      const stored = getStoredGoogleUser();
      queryClient.setQueryData([...MY_PROFILE_QUERY_KEY, stored?.id ?? null], profile);
      showSuccess('Phone number saved to your account.');
    },
    // the payment still goes ahead (SavePhonePrompt), so say only what wasn't saved
    onError: (err: any) => {
      const expired = err?.message === GOOGLE_SESSION_EXPIRED;
      if (expired && options?.signInOnExpiry) return;
      showError(
        expired
          ? translate('Your phone number was not saved. Please sign in with Google again.')
          : `${translate(readableError(err?.message))} ${translate('Your phone number was not saved.')}`,
      );
    },
  });
}
