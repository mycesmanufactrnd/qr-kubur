// @ts-nocheck
// Kariah registrations from the public form (deathcharitymember, isapproved
// false = pending), approved by the mosque's organisation admin. The list is
// scoped server-side to the admin's organisation (superadmin sees all).
// No Reject: deathcharitymember has nowhere to store a rejection — held until
// the senior decides (memory/50-todo/ahli-kariah-module.md).
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Users, CheckCircle } from "lucide-react";
import { useIsNarrow } from "@/hooks/useIsNarrow";
import MobileManageQariahRegistration from "@/pages/Mobile/ManageQariahRegistration";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import SearchBar from "@/components/forms/SearchBar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Breadcrumb from "@/components/Breadcrumb";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import AccessDeniedComponent from "@/components/AccessDeniedComponent";
import InlineLoadingComponent from "@/components/InlineLoadingComponent";
import NoDataTableComponent from "@/components/NoDataTableComponent";
import { useAdminAccess } from "@/utils/auth";
import { FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
import { createPageUrl } from "@/utils";
import { useCrudPermissions } from "@/components/PermissionsContext";
import { translate } from "@/utils/translations";
import QariahStatusBadge, {
  KARIAH_STATUSES,
  kariahStatusLabel,
} from "@/components/QariahStatusBadge";
import {
  useGetKariahMemberPaginated,
  useKariahMemberMutations,
  kariahStatusOf,
} from "@/mutations/useDeathCharityMemberMutations";

// Family registrations (registered by a main member's Google account): the
// relationship and the main member's name, under the person's name.
function FamilyRegistrationNote({ member }) {
  if (!member.relationship) return null;
  return (
    <div className="text-xs font-normal text-slate-500 dark:text-slate-400">
      {translate(FAMILY_RELATION_LABEL_KEYS[member.relationship] ?? "Other")}
      {member.parent?.fullname &&
        ` · ${translate("Main Member")}: ${member.parent.fullname}`}
    </div>
  );
}

export default function ManageQariahRegistration() {
  const isNarrow = useIsNarrow();
  return isNarrow ? (
    <MobileManageQariahRegistration />
  ) : (
    <ManageQariahRegistrationDesktop />
  );
}

function ManageQariahRegistrationDesktop() {
  const { loadingUser, hasAdminAccess, currentUser } = useAdminAccess();
  const {
    loading: permissionsLoading,
    canView,
    canApprove,
  } = useCrudPermissions("kariah");

  const [searchParams, setSearchParams] = useSearchParams();
  const urlPage = parseInt(searchParams.get("page") || "1");
  const urlFullName = searchParams.get("fullname") || "";
  // pending first — that's what the admin comes here to act on
  const urlStatus = searchParams.has("status")
    ? searchParams.get("status") || null
    : "pending";

  const [tempFullName, setTempFullName] = useState(urlFullName);
  const [tempStatus, setTempStatus] = useState(urlStatus);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [memberToApprove, setMemberToApprove] = useState(null);

  const { kariahMemberList, totalPages, isLoading } =
    useGetKariahMemberPaginated({
      page: urlPage,
      pageSize: itemsPerPage,
      filterFullName: urlFullName,
      filterStatus: KARIAH_STATUSES.includes(urlStatus) ? urlStatus : null,
      enabled: canView,
    });
  const { items, total } = kariahMemberList;

  const { approveKariahMember } = useKariahMemberMutations();

  const handleSearch = () => {
    const params = { page: "1", status: tempStatus ?? "" };
    if (tempFullName) params.fullname = tempFullName;
    setSearchParams(params);
  };

  const handleReset = () => {
    setTempFullName("");
    setTempStatus("pending");
    setSearchParams({});
  };

  // A push notification deep-links here; send a logged-out visitor to log in
  // (with a return path) instead of a dead-end Access Denied.
  useEffect(() => {
    if (loadingUser || currentUser) return;
    window.location.href = `${createPageUrl("AppUserLogin")}?return=${encodeURIComponent(
      window.location.pathname + window.location.search,
    )}`;
  }, [loadingUser, currentUser]);

  if (loadingUser || permissionsLoading || !currentUser) {
    return <PageLoadingComponent />;
  }

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: translate("Admin Dashboard"), page: "AdminDashboard" },
        {
          label: translate("Kariah Registrations"),
          page: "ManageQariahRegistration",
        },
      ]}
    />
  );

  if (!hasAdminAccess || !canView)
    return (
      <div className="space-y-6">
        {breadcrumb}
        <AccessDeniedComponent />
      </div>
    );

  const isMutating = approveKariahMember.isPending;

  return (
    <div className="space-y-6">
      {breadcrumb}

      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Users className="w-6 h-6 text-emerald-600" />
        {translate("Kariah Registrations")}
      </h1>

      <SearchBar
        onSearch={handleSearch}
        onReset={handleReset}
        filters={[
          {
            type: "text",
            key: "fullname",
            value: tempFullName,
            onChange: setTempFullName,
            label: translate("Full Name"),
          },
          {
            type: "select",
            key: "status",
            value: String(tempStatus),
            onChange: (v) => setTempStatus(v || null),
            label: translate("Status"),
            options: KARIAH_STATUSES.map((s) => ({
              value: s,
              label: kariahStatusLabel(s),
            })),
          },
        ]}
      />

      <Card className="border-0 shadow-md dark:bg-slate-800">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{translate("Full Name")}</TableHead>
                <TableHead>{translate("IC No")}</TableHead>
                <TableHead>{translate("Contact")}</TableHead>
                <TableHead>{translate("Address")}</TableHead>
                <TableHead>{translate("Mosque")}</TableHead>
                <TableHead>{translate("Registered")}</TableHead>
                <TableHead className="text-center">
                  {translate("Status")}
                </TableHead>
                {canApprove && (
                  <TableHead className="text-center">
                    {translate("Action")}
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <InlineLoadingComponent isTable colSpan={8} />
              ) : items.length === 0 ? (
                <NoDataTableComponent colSpan={8} />
              ) : (
                items.map((member) => (
                  <TableRow
                    key={member.id}
                    className={
                      !member.isapproved
                        ? "bg-amber-50 dark:bg-amber-900/10"
                        : ""
                    }
                  >
                    <TableCell className="font-medium">
                      {member.fullname}
                      <FamilyRegistrationNote member={member} />
                    </TableCell>
                    <TableCell>{member.icnumber}</TableCell>
                    <TableCell className="text-sm">
                      <div>{member.phone || "—"}</div>
                      {member.email && (
                        <div className="text-xs text-slate-500">
                          {member.email}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm max-w-[260px]">
                      {member.address || "—"}
                    </TableCell>
                    <TableCell>{member.mosque?.name ?? "—"}</TableCell>
                    <TableCell className="text-sm text-slate-500">
                      {member.createdat
                        ? new Date(member.createdat).toLocaleDateString("ms-MY")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <QariahStatusBadge status={kariahStatusOf(member)} />
                    </TableCell>
                    {canApprove && (
                      <TableCell className="text-center">
                        {!member.isapproved && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setMemberToApprove(member)}
                            title={translate("Approve")}
                            aria-label={translate("Approve")}
                            disabled={isMutating}
                          >
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        {totalPages > 0 && (
          <Pagination
            currentPage={urlPage}
            totalPages={totalPages}
            onPageChange={(p) =>
              setSearchParams({
                ...Object.fromEntries(searchParams),
                page: p.toString(),
              })
            }
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={(v) => {
              setItemsPerPage(v);
              setSearchParams({
                ...Object.fromEntries(searchParams),
                page: "1",
              });
            }}
            totalItems={total}
          />
        )}
      </Card>

      <ConfirmDialog
        open={!!memberToApprove}
        onOpenChange={(open) => !open && setMemberToApprove(null)}
        title={translate("Approve Registration")}
        description={`${translate("Approve")} "${memberToApprove?.fullname}" ${translate("as a Kariah member of")} ${memberToApprove?.mosque?.name ?? ""}?`}
        confirmText={translate("Approve")}
        onConfirm={() =>
          approveKariahMember.mutate(memberToApprove.id, {
            onSettled: () => setMemberToApprove(null),
          })
        }
      />
    </div>
  );
}
