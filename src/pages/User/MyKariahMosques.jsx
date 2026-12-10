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
    <div className="min-h-screen flex flex-col lg:min-h-0 lg:max-w-5xl lg:mx-auto lg:w-full">
      <BackNavigation title={translate("Enrolled Mosques")} />

      {/* lg+: mosque card on the left, family members on the right; a lone
          child (empty state / loader) spans both columns. */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 space-y-3 lg:max-w-none lg:px-0 lg:py-0 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-6 lg:items-start lg:space-y-0 lg:[&>*:only-child]:col-span-full">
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
            <div className="contents lg:block lg:space-y-3">
              <h2 className="hidden lg:flex lg:items-center lg:h-10 text-sm font-semibold text-slate-800 dark:text-slate-100">
                {translate("Mosque")}
              </h2>
              <RegistrationCard registration={membership} />
            </div>

            <section
              aria-labelledby="family-members-heading"
              className="pt-4 space-y-3 lg:pt-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2">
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
                <Button
                  type="button"
                  size="sm"
                  onClick={goAddFamily}
                  disabled={familyFull}
                  className="h-10 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  {translate("Add Family Member")}
                </Button>
              </div>

              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                {family.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                    {translate("No family members registered yet.")}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                    {family.map((f) => (
                      <FamilyMemberRow
                        key={f.id}
                        member={f}
                        parentName={membership.fullname}
                        onRemove={() => setMemberToRemove(f)}
                        isRemoving={
                          deleteMyKariahFamilyMember.isPending &&
                          deleteMyKariahFamilyMember.variables === f.id
                        }
                      />
                    ))}
                  </ul>
                )}
              </div>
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
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight break-words min-w-0">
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

  const bodyClass = "flex flex-1 min-w-0 items-start gap-3 p-4 pr-2";

  // The card is a div: the link covers the body only, so the slip button
  // can sit beside it (a button can't be nested inside a link).
  return (
    <div className="flex items-center bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm lg:transition-shadow lg:hover:shadow-md">
      {r.mosque?.id ? (
        <Link
          to={`${createPageUrl("MosqueDetailsPage")}?id=${r.mosque.id}`}
          className={`${bodyClass} rounded-l-2xl active:scale-[0.99] transition`}
        >
          {body}
        </Link>
      ) : (
        <div className={bodyClass}>{body}</div>
      )}
      <KariahSlipButton registration={r} className="mr-2" />
    </div>
  );
}

// Remove only while pending: approved family members are the mosque admin's.
function FamilyMemberRow({ member: m, parentName, onRemove, isRemoving }) {
  const isPending = !m.isapproved;
  return (
    <li className="flex items-start gap-2 p-4">
      <div className="flex-1 min-w-0 space-y-1">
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

      <div className="flex shrink-0 items-center -my-1">
        <KariahSlipButton registration={{ ...m, parentName }} />
        {isPending && (
          <Button
            type="button"
            variant="ghost"
            onClick={onRemove}
            disabled={isRemoving}
            aria-label={translate("Remove Family Member")}
            title={translate("Remove Family Member")}
            className="h-10 w-10 p-0 rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-900/20"
          >
            {isRemoving ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>
        )}
      </div>
    </li>
  );
}

// Compact icon button; sits beside the main card link, never inside it.
function KariahSlipButton({ registration, className = "" }) {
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

  const label = translate("Download Registration Slip");
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={handleDownload}
      disabled={isGenerating}
      aria-label={label}
      title={label}
      className={`h-10 w-10 p-0 rounded-xl text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/20 ${className}`}
    >
      {isGenerating ? (
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4" aria-hidden="true" />
      )}
    </Button>
  );
}

function EmptyState({ message, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-4 py-14 px-6 lg:py-20 lg:rounded-3xl lg:border lg:border-slate-100 lg:bg-white lg:shadow-sm lg:dark:border-slate-700 lg:dark:bg-slate-800">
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
