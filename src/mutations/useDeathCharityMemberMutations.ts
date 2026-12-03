import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { trpc, trpcClient } from '@/utils/trpc';
import { useAdminAccess, getStoredGoogleUser, getGoogleIdToken } from '@/utils/auth';
import { apiUrl, getAuthHeaders } from '@/utils';
import { showApiError, showError, showSuccess } from '@/components/ToastrNotification';
import { useGetAccessibleOrgIds } from '@/mutations/useOrganisationMutations';

type useGetDeathCharityMemberPaginatedParams = {
  page?: number;
  pageSize?: number;
  filterFullName?: string;
  filterIcNumber?: string;
  filterDeathCharityId?: number | null;
  sortField?: string;
  sortOrder?: string;
};

const titleMessage = 'Death Charity Member';

export function useGetDeathCharityMemberPaginated({
  page,
  pageSize,
  filterFullName,
  filterIcNumber,
  filterDeathCharityId,
  sortField,
  sortOrder,
}: useGetDeathCharityMemberPaginatedParams) {
  const { hasAdminAccess } = useAdminAccess();

  const { data, isLoading, refetch, error } =
    trpc.deathCharityMember.getPaginated.useQuery(
      {
        page, pageSize, filterFullName,
        filterIcNumber,
        filterDeathCharityId,
        sortField,
        sortOrder: sortOrder === 'ASC' || sortOrder === 'DESC' ? sortOrder : undefined,
      },
      { enabled: hasAdminAccess }
    );

  const deathCharityMemberList = { items: data?.items ?? [], total: data?.total ?? 0 };
  const totalPages = Math.ceil(deathCharityMemberList.total / (pageSize ?? 10));

  return { deathCharityMemberList, totalPages, isLoading, refetch, error };
}

export function useDeathCharityMemberMutations() {
  const trpcUtils = trpc.useUtils();

  const invalidateAll = () => {
    trpcUtils.deathCharityMember.getPaginated.invalidate();
    trpcUtils.deathCharityMember.searchByDeathCharity.invalidate();
    trpcUtils.deathCharityMember.getMemberByDeathCharity.invalidate();
  };

  const createDeathCharityMember = trpc.deathCharityMember.create.useMutation({
    onSuccess: () => { 
      showSuccess(titleMessage, 'create'); 
      invalidateAll(); 
    },
    onError: (err) => showApiError(err),
  });

  const updateDeathCharityMember = trpc.deathCharityMember.update.useMutation({
    onSuccess: () => { 
      showSuccess(titleMessage, 'update'); 
      invalidateAll(); 
    },
    onError: (err) => showApiError(err),
  });

  const deleteDeathCharityMember = trpc.deathCharityMember.delete.useMutation({
    onSuccess: () => { 
      showSuccess(titleMessage, 'delete'); 
      invalidateAll(); 
    },
    onError: (err) => showApiError(err),
  });

  const upsertDeathCharityDependents = trpc.deathCharityMember.upsertDependents.useMutation({
    onSuccess: () => {
      showSuccess(titleMessage, 'save');
      invalidateAll();
    },
    onError: (err) => showApiError(err),
  });

  const createPublicDeathCharityMember = trpc.deathCharityMember.createPublic.useMutation({
    onSuccess: () => {
      showSuccess(titleMessage, 'create');
      invalidateAll();
    },
    onError: (err) => showApiError(err),
  });

  return { 
    createDeathCharityMember, 
    updateDeathCharityMember, 
    deleteDeathCharityMember, 
    upsertDeathCharityDependents,
    createPublicDeathCharityMember,
  }
}

export function useGetMemberByDeathCharity(deathCharityId: any) {
  const { isSuperAdmin } = useAdminAccess();

  return trpc.deathCharityMember.getMemberByDeathCharity.useQuery(
    { deathcharityId: Number(deathCharityId), isSuperAdmin: isSuperAdmin }, 
    { enabled: !!deathCharityId }
  );
}

export function useGetDependentsByMember(memberId: any) {
  const { isSuperAdmin } = useAdminAccess();

  return trpc.deathCharityMember.getDependentsByMember.useQuery(
    { memberId: Number(memberId), isSuperAdmin: isSuperAdmin }, 
    { enabled: !!memberId }
  );
}

export function useSearchMemberByDeathCharity(
  deathCharityId: number | null,
  keyword: string,
  limit: number = 10,
) {
  const trimmedKeyword = (keyword || '').trim();

  return trpc.deathCharityMember.searchByDeathCharity.useQuery(
    { deathcharityId: Number(deathCharityId), keyword: trimmedKeyword, limit },
    { enabled: !!deathCharityId && trimmedKeyword.length > 1 }
  );
}

export function useGetDeathCharityOrganisations(
  organisationId: number | null | undefined,
  options?: { enabled?: boolean },
) {
  const { data = [], isLoading } = trpc.deathCharityMember.getOrganisations.useQuery(
    { organisationId },
    options?.enabled === undefined ? undefined : { enabled: options.enabled },
  );
  return { organisations: data, isLoading };
}

type GetMosquesByStateParams = {
  state?: string | null;
  organisationId?: number | null;
  canArrangeFuneral?: boolean;
  hasKariahRegistration?: boolean;
};

export function useGetMosquesByState(
  params: GetMosquesByStateParams,
  options?: { enabled?: boolean },
) {
  const { data = [], isLoading } = trpc.deathCharityMember.getMosquesByState.useQuery(
    params,
    options?.enabled === undefined ? undefined : { enabled: options.enabled },
  );
  return { mosques: data, isLoading };
}

type SearchByIcNumberParams = {
  icnumber: string;
  mosqueId?: number | null;
  searchCase?: boolean;
};

export function useSearchDeathCharityMemberByIcNumber(
  params: SearchByIcNumberParams,
  options?: { enabled?: boolean; staleTime?: number; refetchOnWindowFocus?: boolean },
) {
  return trpc.deathCharityMember.searchByIcNumber.useQuery(params, {
    enabled: options?.enabled ?? !!params.icnumber,
    ...(options?.staleTime !== undefined ? { staleTime: options.staleTime } : {}),
    ...(options?.refetchOnWindowFocus !== undefined
      ? { refetchOnWindowFocus: options.refetchOnWindowFocus }
      : {}),
  });
}

// ---------------------------------------------------------------------------
// Kariah registration (deathcharitymember rows with isapproved pending/true).
// Registering requires a Google sign-in; the backend links the member to that
// googleuser. Nothing about the registration is stored on the device.
// ---------------------------------------------------------------------------

const kariahTitleMessage = 'Kariah Registration';

// "pending" / "approved" — the admin filter and status badge both use these
export type KariahStatus = 'pending' | 'approved';
export const kariahStatusOf = (member?: { isapproved?: boolean } | null): KariahStatus =>
  member?.isapproved ? 'approved' : 'pending';

type useGetKariahMemberPaginatedParams = {
  page?: number;
  pageSize?: number;
  filterFullName?: string | null;
  filterMosqueId?: number | null;
  filterStatus?: KariahStatus | null;
  enabled?: boolean;
};

// Staff list — scoped server-side to the admin's own organisation (+ its
// child organisations); superadmin sees all.
export function useGetKariahMemberPaginated({
  page = 1,
  pageSize = 20,
  filterFullName,
  filterMosqueId,
  filterStatus,
  enabled = true,
}: useGetKariahMemberPaginatedParams) {
  const { hasAdminAccess } = useAdminAccess();

  const { data, isLoading, isFetching, refetch, error } =
    trpc.deathCharityMember.getKariahPaginated.useQuery(
      {
        page,
        pageSize,
        filterFullName: filterFullName || null,
        filterMosqueId: filterMosqueId || null,
        filterIsApproved: filterStatus ? filterStatus === 'approved' : null,
      },
      { enabled: hasAdminAccess && enabled },
    );

  const kariahMemberList = { items: data?.items ?? [], total: data?.total ?? 0 };
  const totalPages = Math.ceil(kariahMemberList.total / pageSize);

  return { kariahMemberList, totalPages, isLoading, isFetching, refetch, error };
}

// getKariahPaginated's maximum page size
const KARIAH_EXPORT_PAGE_SIZE = 100;

// Every kariah member matching the admin page's filters, for Excel/PDF export.
// Pages through getKariahPaginated, so the same server-side org scope applies.
export async function fetchAllKariahMembers({
  filterFullName,
  filterMosqueId,
  filterStatus,
  filterIsApproved,
  filterIsDeceased,
}: Omit<useGetKariahMemberPaginatedParams, 'page' | 'pageSize' | 'enabled'> & {
  // Urus Ahli Kariah filters by these booleans directly, not by filterStatus
  filterIsApproved?: boolean | null;
  filterIsDeceased?: boolean | null;
}) {
  const rows: any[] = [];
  for (let page = 1; ; page++) {
    const data = await trpcClient.deathCharityMember.getKariahPaginated.query({
      page,
      pageSize: KARIAH_EXPORT_PAGE_SIZE,
      filterFullName: filterFullName || null,
      filterMosqueId: filterMosqueId || null,
      filterIsApproved: filterIsApproved ?? (filterStatus ? filterStatus === 'approved' : null),
      filterIsDeceased: filterIsDeceased ?? null,
    });
    const items = data?.items ?? [];
    rows.push(...items);
    if (items.length < KARIAH_EXPORT_PAGE_SIZE || rows.length >= (data?.total ?? 0)) {
      return rows;
    }
  }
}

// Mosques the admin may import kariah members into: those of their own
// organisation and its child organisations (superadmin: every mosque). The
// import endpoint re-checks this scope server-side.
export function useGetKariahImportMosques(options?: { enabled?: boolean }) {
  const { currentUser, isSuperAdmin } = useAdminAccess();
  // isIdOnly query: plain ids
  const accessibleOrgIds = useGetAccessibleOrgIds() as number[];
  const enabled = options?.enabled ?? true;
  const ownOrgId = currentUser?.organisation?.id;
  const orgIds = accessibleOrgIds.length > 0 ? accessibleOrgIds : ownOrgId ? [ownOrgId] : [];
  const inputs = isSuperAdmin ? [{}] : orgIds.map((organisationId) => ({ organisationId }));

  const results = trpc.useQueries((t) =>
    inputs.map((input) => t.deathCharityMember.getMosquesByState(input, { enabled })),
  );

  const byId = new Map<number, { id: number; name: string; state?: string | null }>();
  results.forEach((r) => (r.data ?? []).forEach((m: any) => byId.set(m.id, m)));
  const mosques = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));

  return {
    mosques,
    isLoading: enabled && results.some((r) => r.isLoading),
    isError: results.some((r) => r.isError),
  };
}

export type KariahImportResult = { count: number; errors: string[] };

// Bulk CSV/Excel import of approved main members into one mosque. A REST
// route (multipart), not tRPC; the server answers { error } on failure.
export function useImportKariahMembers() {
  const trpcUtils = trpc.useUtils();
  return useMutation({
    mutationFn: async ({ file, mosqueId }: { file: File; mosqueId: number }) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(
        apiUrl(`/api/upload/kariah/bulk?mosqueId=${encodeURIComponent(mosqueId)}`),
        { method: 'POST', headers: getAuthHeaders(), credentials: 'include', body: formData },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Import failed');
      return data as KariahImportResult;
    },
    onSuccess: () => trpcUtils.deathCharityMember.getKariahPaginated.invalidate(),
  });
}

const MY_KARIAH_QUERY_KEY = ['deathCharityMember', 'getMyKariah'];

export function useKariahMemberMutations() {
  const trpcUtils = trpc.useUtils();
  const queryClient = useQueryClient();

  const invalidateAll = () => {
    trpcUtils.deathCharityMember.getKariahPaginated.invalidate();
    trpcUtils.deathCharityMember.checkKariahStatus.invalidate();
    queryClient.invalidateQueries({ queryKey: MY_KARIAH_QUERY_KEY });
  };

  // Public form — the page shows its own success screen, so no toast here.
  const registerKariahMember = trpc.deathCharityMember.registerKariah.useMutation({
    onSuccess: () => invalidateAll(),
    onError: (err) => showApiError(err),
  });

  const approveKariahMember = trpc.deathCharityMember.approveMember.useMutation({
    onSuccess: () => {
      showSuccess(kariahTitleMessage, 'approve');
      invalidateAll();
    },
    onError: (err) => showApiError(err),
  });

  // The main account removes one of its own family members — the server only
  // allows it while that registration is still pending.
  const deleteMyKariahFamilyMember = useMutation({
    mutationFn: async (id: number) => {
      const googleIdToken = await getGoogleIdToken();
      if (!googleIdToken) throw new Error(GOOGLE_SESSION_EXPIRED);
      return trpcClient.deathCharityMember.deleteMyKariahFamilyMember.mutate({
        googleIdToken,
        id,
      });
    },
    onSuccess: () => {
      showSuccess('Family member removed.');
      invalidateAll();
    },
    onError: (err) =>
      err?.message === GOOGLE_SESSION_EXPIRED
        ? showError('Please sign in with Google to continue.')
        : showApiError(err),
  });

  return { registerKariahMember, approveKariahMember, deleteMyKariahFamilyMember };
}

// Thrown by useMyKariahMembership when the app has a stored Google user but
// Firebase can no longer give an ID token (the user must sign in again).
export const GOOGLE_SESSION_EXPIRED = 'GOOGLE_SESSION_EXPIRED';

// The signed-in Google user's own kariah membership (main member + `family`),
// or null. getMyKariah is a tRPC mutation (token in the POST body, not the
// URL), wrapped in useQuery for caching/refetch.
export function useMyKariahMembership(options?: { enabled?: boolean }) {
  const googleUserId = getStoredGoogleUser()?.id ?? null;
  return useQuery({
    queryKey: [...MY_KARIAH_QUERY_KEY, googleUserId],
    enabled: (options?.enabled ?? true) && !!googleUserId,
    staleTime: 0,
    // the app default is refetchOnMount: false — an approval must show up
    // when the user comes back to the dashboard, not only on a full reload
    refetchOnMount: true,
    retry: false,
    queryFn: async () => {
      const googleIdToken = await getGoogleIdToken();
      if (!googleIdToken) throw new Error(GOOGLE_SESSION_EXPIRED);
      return trpcClient.deathCharityMember.getMyKariah.mutate({ googleIdToken });
    },
  });
}

// The person with this IC when it is the signed-in account's own main member
// or one of its family members (the server compares; family members come with
// relationship + parentName) — the IC search card uses it for the full slip.
// Null when not signed in or the IC isn't one of the account's members.
export async function fetchMyKariahForIc(icnumber: string) {
  if (!getStoredGoogleUser()) return null;
  const googleIdToken = await getGoogleIdToken();
  if (!googleIdToken) return null;
  return trpcClient.deathCharityMember.getMyKariah.mutate({ googleIdToken, icnumber });
}

// Public status check by IC + mosque — returns only { isapproved, mosque }, or
// null when there is no registration at that mosque.
export function useCheckKariahStatus(
  params: { icnumber: string; mosqueId: number | null },
  options?: { enabled?: boolean },
) {
  return trpc.deathCharityMember.checkKariahStatus.useQuery(
    { icnumber: params.icnumber, mosqueId: params.mosqueId as number },
    {
      enabled:
        (options?.enabled ?? true) && !!params.icnumber && !!params.mosqueId,
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: false,
    },
  );
}
