import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { trpcClient } from '@/utils/trpc';
import { getGoogleIdToken, getStoredGoogleUser, setStoredGoogleAuth } from '@/utils/auth';
import { showError, showSuccess } from '@/components/ToastrNotification';
import { GOOGLE_SESSION_EXPIRED } from '@/mutations/useDeathCharityMemberMutations';

const MY_PROFILE_QUERY_KEY = ['google', 'getMyProfile'];

export type GoogleProfileInput = {
  name: string;
  phone: string;
  address: string;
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

export function useUpdateMyGoogleProfile() {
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
      // The payment forms pre-fill from this key (Settings > Phone Number).
      if (profile.phone) localStorage.setItem('userphoneno', profile.phone);
      else localStorage.removeItem('userphoneno');
      showSuccess('Profile updated.');
    },
    onError: (err: any) =>
      showError(
        err?.message === GOOGLE_SESSION_EXPIRED
          ? 'Please sign in with Google to continue.'
          : err?.message || 'Operation failed',
      ),
  });
}
