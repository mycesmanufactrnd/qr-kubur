// @ts-nocheck
// "Masjid Berdaftar": the mosque the signed-in Google user is registered with
// as a Kariah member (the deathcharitymember linked to their googleuser), plus
// the family members that main member registered (deathcharitymember.parentId).
// Registering itself happens on UserKariahRegistration (?mode=family for family).
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  Loader2,
  MapPin,
  ChevronRight,
  UserPlus,
  Download,
  Trash2,
} from "lucide-react";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import QariahStatusBadge from "@/components/QariahStatusBadge";
import { createPageUrl } from "@/utils";
import { translate } from "@/utils/translations";
import { getStoredGoogleUser } from "@/utils/auth";
import ConfirmDialog from "@/components/ConfirmDialog";
import { showError } from "@/components/ToastrNotification";
import { generateKariahSlipPdf } from "@/components/PDF/KariahSlip";
import { FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
import {
  useMyKariahMembership,
  useKariahMemberMutations,
  kariahStatusOf,
  GOOGLE_SESSION_EXPIRED,
} from "@/mutations/useDeathCharityMemberMutations";

// same cap the server enforces in registerKariah
const MAX_FAMILY_MEMBERS = 10;

export default function MyKariahMosques() {
  const navigate = useNavigate();
  const [signInOpen, setSignInOpen] = useState(false);
  const isSignedIn = !!getStoredGoogleUser();
  const { data: membership, isLoading, error, refetch } =
    useMyKariahMembership();
  const { deleteMyKariahFamilyMember } = useKariahMemberMutations();
  const [memberToRemove, setMemberToRemove] = useState(null);

  const needsSignIn =
    !isSignedIn ||
    error?.message === GOOGLE_SESSION_EXPIRED ||
    error?.data?.code === "FORBIDDEN";

  const goRegister = () => navigate(createPageUrl("UserKariahRegistration"));
  const goAddFamily = () =>
    navigate(`${createPageUrl("UserKariahRegistration")}?mode=family`);

  const family = membership?.family ?? [];
  const familyFull = family.length >= MAX_FAMILY_MEMBERS;

  return (
    <div className="min-h-screen flex flex-col">
      <BackNavigation title={translate("Enrolled Mosques")} />

      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 space-y-3">
        {needsSignIn ? (
          <EmptyState
            message={translate(
              "Please sign in with Google to see the mosques you registered with.",
            )}
            action={
              <Button
                onClick={() => setSignInOpen(true)}
                className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
              >
                {translate("Sign in with Google")}
              </Button>
            }
          />
        ) : isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          </div>
        ) : error ? (
          <EmptyState
            message={translate("Unable to load your mosques. Please try again.")}
            action={
              <Button variant="outline" className="rounded-xl" onClick={() => refetch()}>
                {translate("Retry")}
              </Button>
            }
          />
        ) : !membership ? (
          <EmptyState
            message={translate("You have not registered with any mosque yet.")}
            action={
              <Button
                onClick={goRegister}
                className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                {translate("Register as Kariah Member")}
              </Button>
            }
          />
        ) : (
          <>
            <div className="space-y-2">
              <RegistrationCard registration={membership} />
              <KariahSlipButton registration={membership} />
            </div>

            <section
              aria-labelledby="family-members-heading"
              className="pt-4 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="family-members-heading"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  {translate("Family Members")}
                </h2>
                <span className="text-xs text-slate-400">
                  {family.length}/{MAX_FAMILY_MEMBERS}
                </span>
              </div>

              {family.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {translate("No family members registered yet.")}
                </p>
              ) : (
                family.map((f) => (
                  <FamilyMemberCard
                    key={f.id}
                    member={f}
                    parentName={membership.fullname}
                    onRemove={() => setMemberToRemove(f)}
                    isRemoving={
                      deleteMyKariahFamilyMember.isPending &&
                      deleteMyKariahFamilyMember.variables === f.id
                    }
                  />
                ))
              )}

              <Button
                type="button"
                onClick={goAddFamily}
                disabled={familyFull}
                className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
              >
                <UserPlus className="w-4 h-4 mr-2" aria-hidden="true" />
                {translate("Add Family Member")}
              </Button>
              {familyFull && (
                <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                  {translate(
                    "You can register up to {max} family members.",
                  ).replace("{max}", String(MAX_FAMILY_MEMBERS))}
                </p>
              )}
            </section>
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!memberToRemove}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title={translate("Remove Family Member")}
        isDelete
        itemToDelete={memberToRemove?.fullname}
        onConfirm={() => {
          deleteMyKariahFamilyMember.mutate(memberToRemove.id);
          setMemberToRemove(null);
        }}
      />

      <GoogleSignInDialog
        open={signInOpen}
        onOpenChange={setSignInOpen}
        message={translate("Please sign in with Google to continue.")}
        onLoginSuccess={() => refetch()}
      />
    </div>
  );
}

function RegistrationCard({ registration: r }) {
  const body = (
    <>
      <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
        <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
      </div>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">
            {r.mosque?.name ?? "—"}
          </p>
          <QariahStatusBadge status={kariahStatusOf(r)} className="shrink-0" />
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400">
          {r.mosque?.state && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {r.mosque.state}
            </span>
          )}
          <span>{r.fullname}</span>
          <span>
            {new Date(r.createdat).toLocaleDateString("ms-MY")}
          </span>
        </div>
      </div>
      {r.mosque?.id && (
        <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 self-center" />
      )}
    </>
  );

  const className =
    "flex items-start gap-3 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 shadow-sm";

  return r.mosque?.id ? (
    <Link
      to={`${createPageUrl("MosqueDetailsPage")}?id=${r.mosque.id}`}
      className={`${className} active:scale-[0.99] transition`}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

// Not a link (unlike RegistrationCard), so its buttons can sit inside it.
// Remove only while pending: approved family members are the mosque admin's.
function FamilyMemberCard({ member: m, parentName, onRemove, isRemoving }) {
  const isPending = !m.isapproved;
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 shadow-sm space-y-3">
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight break-words min-w-0">
            {m.fullname}
          </p>
          <QariahStatusBadge status={kariahStatusOf(m)} className="shrink-0" />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
          {m.relationship && (
            <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {translate(FAMILY_RELATION_LABEL_KEYS[m.relationship] ?? "Other")}
            </span>
          )}
          {m.mosque?.name && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              {m.mosque.name}
            </span>
          )}
          <span>{new Date(m.createdat).toLocaleDateString("ms-MY")}</span>
        </div>
      </div>

      {/* stacked on phones: the slip label is too long to share a row */}
      <div className="flex flex-col sm:flex-row gap-2">
        <KariahSlipButton
          registration={{ ...m, parentName }}
          className="w-full sm:flex-1 h-11 rounded-xl"
        />
        {isPending && (
          <Button
            type="button"
            variant="outline"
            onClick={onRemove}
            disabled={isRemoving}
            className="w-full sm:w-auto h-11 rounded-xl text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-900 dark:hover:bg-red-900/20"
          >
            {isRemoving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
            )}
            {translate("Remove")}
          </Button>
        )}
      </div>
    </div>
  );
}

// Outside the main card: that card is a link, and a button can't sit inside one.
function KariahSlipButton({ registration, className = "w-full h-11 rounded-xl" }) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      await generateKariahSlipPdf(registration);
    } catch {
      showError(
        translate("Could not create the registration slip. Please try again."),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleDownload}
      disabled={isGenerating}
      className={className}
    >
      {isGenerating ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 mr-2" aria-hidden="true" />
      )}
      {translate("Download Registration Slip")}
    </Button>
  );
}

function EmptyState({ message, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-4 py-14 px-6">
      <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
        <Users className="w-8 h-8 text-emerald-500" />
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
        {message}
      </p>
      {action}
    </div>
  );
}
