// @ts-nocheck
import { useState, useEffect, useRef, Fragment } from "react";
import { useForm, Controller } from "react-hook-form";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Search,
  RotateCcw,
  MapPin,
  Info,
  Users,
  Building2,
} from "lucide-react";
import BackNavigation from "@/components/BackNavigation";
import KariahRegistrationIcon from "@/components/icons/KariahRegistrationIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import TextInputForm from "@/components/forms/TextInputForm";
import SelectForm from "@/components/forms/SelectForm";
import Select2Form from "@/components/forms/Select2Form";
import { trpc } from "@/utils/trpc";
import { translate } from "@/utils/translations";
import { STATES_MY, FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
import { createPageUrl } from "@/utils";
import { useLocationContext } from "@/providers/LocationProvider";
import { initFCM } from "@/firebase/firebase";
import { defaultKariahRegistration } from "@/utils/defaultformfields";
import {
  useCheckKariahStatus,
  useKariahMemberMutations,
  useMyKariahMembership,
  fetchMyKariahForIc,
  GOOGLE_SESSION_EXPIRED,
} from "@/mutations/useDeathCharityMemberMutations";
import { getGoogleIdToken, getStoredGoogleUser } from "@/utils/auth";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import { showError } from "@/components/ToastrNotification";
import { generateKariahSlipPdf } from "@/components/PDF/KariahSlip";

// same cap the server enforces in registerKariah
const MAX_FAMILY_MEMBERS = 10;

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.myces.qubur&pcampaignid=web_share";
const APP_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.myces.qubur&pcampaignid=web_share";

function QrHeader({ title, subtitle }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-emerald-50/50 to-transparent dark:from-emerald-950/40 dark:via-emerald-950/10 pt-8 pb-6">
      <div className="pointer-events-none absolute left-1/2 top-[-90px] -translate-x-1/2 w-72 h-72 rounded-full bg-emerald-200/40 dark:bg-emerald-800/20 blur-3xl" />
      <div className="relative px-4 max-w-lg mx-auto w-full flex flex-col items-center text-center gap-2.5">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/25">
          <KariahRegistrationIcon className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function AppDownloadFooter() {
  return (
    <div className="border-t border-slate-100 dark:border-slate-800">
      <div className="max-w-lg mx-auto w-full px-4 pt-5 pb-8 flex flex-col items-center text-center gap-3">
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {translate("Get the Qubur App for faster access")}
        </p>
        <div className="flex items-center gap-3">
          <a
            href={APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Download on the App Store"
            className="transition-transform active:scale-95"
          >
            <img
              src="/applestore.png"
              alt="Download on the App Store"
              className="h-9 w-auto object-contain"
            />
          </a>
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get it on Google Play"
            className="transition-transform active:scale-95"
          >
            <img
              src="/playstore.png"
              alt="Get it on Google Play"
              className="h-9 w-auto object-contain"
            />
          </a>
        </div>
      </div>
    </div>
  );
}

// result / register cards slide in after "Cari", like the app's other reveals
const REVEAL =
  "animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none";

// Semak -> Daftar: shows where the user is in the check-then-register flow.
const StepIndicator = ({ labels, active }) => (
  <div className="flex items-center gap-2">
    {labels.map((label, i) => {
      const step = i + 1;
      const reached = step <= active;
      return (
        <Fragment key={step}>
          {i > 0 && (
            <div
              className={`h-px flex-1 transition-colors duration-300 ${reached ? "bg-emerald-400" : "bg-slate-200 dark:bg-slate-700"}`}
            />
          )}
          <div className="flex items-center gap-1.5">
            <span
              className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center transition-colors duration-300 ${reached ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400 dark:bg-slate-700"}`}
            >
              {step}
            </span>
            <span
              className={`text-xs font-medium ${step === active ? "text-slate-800 dark:text-slate-100" : "text-slate-400"}`}
            >
              {label}
            </span>
          </div>
        </Fragment>
      );
    })}
  </div>
);

// `action`: optional control shown at the right end of the title row
const SectionTitle = ({ children, action }) => (
  <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100 dark:border-slate-700">
    <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
      {children}
    </p>
    {action}
  </div>
);

const formatIcDisplay = (icnumber) => {
  const digits = (icnumber || "").replace(/\D/g, "");
  if (digits.length <= 6) return digits;
  if (digits.length <= 8) return `${digits.slice(0, 6)}-${digits.slice(6)}`;
  return `${digits.slice(0, 6)}-${digits.slice(6, 8)}-${digits.slice(8)}`;
};

// Who is being registered. An option with a hint is unavailable (the hint
// says why) unless it is the one already selected.
function RegisterForToggle({ isFamilyMode, onChange, hints }) {
  const options = [
    { family: false, label: translate("Myself"), hint: hints.self },
    { family: true, label: translate("Family Member"), hint: hints.family },
  ];
  const shownHint = options.find(
    (o) => o.hint && o.family !== isFamilyMode,
  )?.hint;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {translate("Register For")}
        </span>
        <div
          role="radiogroup"
          aria-label={translate("Register For")}
          className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-700"
        >
          {options.map((o) => {
            const selected = o.family === isFamilyMode;
            return (
              <button
                key={String(o.family)}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={!selected && !!o.hint}
                onClick={() => !selected && onChange(o.family)}
                className={`h-7 px-3 rounded-md text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  selected
                    ? "bg-white dark:bg-slate-600 text-emerald-700 dark:text-emerald-300 shadow-sm"
                    : "text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-white"
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
      {shownHint && (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 text-right">
          {shownHint}
        </p>
      )}
    </div>
  );
}

const InfoRow = ({ label, value }) => (
  <div className="flex justify-between gap-3 text-sm">
    <span className="text-slate-400">{label}</span>
    <span className="font-medium text-slate-800 dark:text-slate-100 text-right">
      {value}
    </span>
  </div>
);

export default function UserKariahRegistration() {
  const location = useLocation();
  const preselectedMosque = location.state?.mosque;
  const [searchParams, setSearchParams] = useSearchParams();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [selectedState, setSelectedState] = useState("");
  const { userState } = useLocationContext();

  const [hasSearched, setHasSearched] = useState(false);
  const [searchedIc, setSearchedIc] = useState("");
  const [searchMosqueId, setSearchMosqueId] = useState(null);
  const [foundMember, setFoundMember] = useState(null);
  // Registering needs a Google sign-in: the form data waits here while the
  // sign-in dialog is open, then the submit continues.
  const [signInOpen, setSignInOpen] = useState(false);
  const pendingSubmitRef = useRef(null);
  const [isGoogleSignedIn, setIsGoogleSignedIn] = useState(
    () => !!getStoredGoogleUser(),
  );

  const urlParamType = searchParams.get("type");
  const isQrView = urlParamType === "qr";
  // ?mode=family: the signed-in main member registers a family member
  // (relationship + consent; the account's own details are not touched).
  const isFamilyMode = searchParams.get("mode") === "family";
  const navigate = useNavigate();
  // signed-in users only (the hook checks); the "Daftar untuk" toggle needs to
  // know whether the account already has its main member
  const myKariah = useMyKariahMembership();
  const hasMainMember = !!myKariah.data;
  const isFamilyFull =
    (myKariah.data?.family?.length ?? 0) >= MAX_FAMILY_MEMBERS;
  const pageTitle = translate("Kariah Registration");

  const { data: mosques = [], isLoading: mosqueLoading } =
    trpc.deathCharityMember.getMosquesByState.useQuery({
      state: selectedState || null,
      hasKariahRegistration: true,
    });

  const {
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { ...defaultKariahRegistration, relationship: "", consent: false },
  });

  const { registerKariahMember: registerMutation } = useKariahMemberMutations();

  const saveKariahDeviceToken = trpc.kariahDevice.saveToken.useMutation();

  const searchQuery = useCheckKariahStatus({
    icnumber: searchedIc,
    mosqueId: searchMosqueId,
  });

  const isRegistering = hasSearched && !foundMember;
  const searchedMosqueName =
    foundMember?.mosque?.name ??
    mosques.find((m) => m.id === searchMosqueId)?.name;

  useEffect(() => {
    if (!searchedIc || searchQuery.isFetching) return;
    setFoundMember(searchQuery.data ?? null);
    setHasSearched(true);
  }, [searchQuery.data, searchQuery.isFetching, searchedIc]);

  const [isGeneratingSlip, setIsGeneratingSlip] = useState(false);
  const handleDownloadSlip = async () => {
    setIsGeneratingSlip(true);
    try {
      // Full slip when this IC is the signed-in account's own member; if that
      // lookup fails (signed out, expired, rate limit) the short public slip
      // still downloads.
      const myMember = await fetchMyKariahForIc(searchedIc).catch(() => null);
      await generateKariahSlipPdf({
        ...(myMember ?? foundMember),
        icnumber: searchedIc,
      });
    } catch {
      showError(
        translate("Could not create the registration slip. Please try again."),
      );
    } finally {
      setIsGeneratingSlip(false);
    }
  };

  const submitRegistration = async (data, googleIdToken) => {
    const icnumber = data.icnumber.replace(/-/g, "");
    const mosqueId = data.mosqueId ? Number(data.mosqueId) : null;

    const token = await initFCM();

    try {
      await registerMutation.mutateAsync({
        fullname: data.fullname,
        icnumber,
        phone: data.phone || null,
        email: data.email || null,
        address: data.address || null,
        mosque: mosqueId ? { id: mosqueId } : null,
        googleIdToken,
        ...(isFamilyMode ? { relationship: data.relationship } : {}),
      });
    } catch {
      return; // error toast comes from the hook
    }
    setIsSubmitted(true);

    if (token) {
      saveKariahDeviceToken.mutate({
        fcmKariahToken: token,
        icnumber,
        mosqueId,
      });
    }
  };

  // The member is linked to the Google account behind this token (server-side
  // verified), so no token = sign in first, then carry on with the same data.
  const onSubmit = async (data) => {
    const googleIdToken = await getGoogleIdToken();
    if (!googleIdToken) {
      pendingSubmitRef.current = data;
      setSignInOpen(true);
      return;
    }
    await submitRegistration(data, googleIdToken);
  };

  const handleGoogleSignedIn = async () => {
    setIsGoogleSignedIn(true);
    const data = pendingSubmitRef.current;
    pendingSubmitRef.current = null;
    if (!data) return;
    const googleIdToken = await getGoogleIdToken();
    if (!googleIdToken) {
      showError("Google sign-in could not be confirmed. Please try again.");
      return;
    }
    await submitRegistration(data, googleIdToken);
  };

  useEffect(() => {
    if (preselectedMosque?.state) {
      setValue("state", preselectedMosque.state);
      setSelectedState(preselectedMosque.state);
    } else if (userState && STATES_MY.includes(userState)) {
      setValue("state", userState);
      setSelectedState(userState);
    }
  }, [preselectedMosque, userState, setValue]);

  useEffect(() => {
    if (preselectedMosque?.id) {
      setValue("mosqueId", String(preselectedMosque.id));
    }
  }, [preselectedMosque, setValue]);

  const handleSearch = async () => {
    const valid = await trigger(["state", "mosqueId", "icnumber"]);
    if (!valid) return;

    const ic = (getValues("icnumber") || "").replace(/-/g, "").trim();
    const mosqueIdVal = getValues("mosqueId");

    setFoundMember(null);
    setHasSearched(false);
    setSearchMosqueId(mosqueIdVal ? Number(mosqueIdVal) : null);
    setSearchedIc(ic);
  };

  const handleReset = () => {
    setHasSearched(false);
    setSearchedIc("");
    setSearchMosqueId(null);
    setFoundMember(null);
    setValue("fullname", "");
    setValue("phone", "");
    setValue("email", "");
    setValue("address", "");
    setValue("relationship", "");
    setValue("consent", false);
  };

  // "Daftar untuk" switch inside the form: the IC and mosque already searched
  // are the person being registered, so they stay; only the family-only fields
  // reset. The mode lives in ?mode=family so links into family mode keep
  // working; other params (?type=qr) and the preselected mosque in
  // location.state are kept. Family needs a sign-in first (to know the main
  // member), so signed-out users get the sign-in dialog and the form stays.
  const switchMode = (toFamily) => {
    if (toFamily && !isGoogleSignedIn) {
      setSignInOpen(true);
      return;
    }
    const next = new URLSearchParams(searchParams);
    if (toFamily) next.set("mode", "family");
    else next.delete("mode");
    setValue("relationship", "");
    setValue("consent", false);
    setSearchParams(next, { replace: true, state: location.state });
  };

  // an account that is already registered can only add family here. Not while
  // the "submitted" screen shows: registering yourself makes hasMainMember
  // true, and switching then would swap its message to the family one.
  useEffect(() => {
    if (hasMainMember && !isFamilyMode && !isSubmitted) switchMode(true);
  }, [hasMainMember, isSubmitted]);

  const toggleHints = {
    self: hasMainMember ? translate("You're already registered.") : null,
    // while loading, switching would swap the form for the page-level loader
    family: isGoogleSignedIn && myKariah.isLoading
      ? translate("Loading...")
      : isGoogleSignedIn && myKariah.isSuccess && !hasMainMember
        ? translate("Register yourself first.")
        : isFamilyFull
          ? translate("Family member limit reached.")
          : null,
  };
  const registerForToggle = (
    <RegisterForToggle
      isFamilyMode={isFamilyMode}
      onChange={switchMode}
      hints={toggleHints}
    />
  );

  if (isSubmitted) {
    return (
      <div
        className={`min-h-screen flex flex-col ${
          isQrView
            ? "bg-gradient-to-b from-emerald-50/40 via-white to-white dark:from-emerald-950/10 dark:via-slate-900 dark:to-slate-900"
            : ""
        }`}
      >
        {isQrView ? (
          <QrHeader title={pageTitle} />
        ) : (
          <BackNavigation title={pageTitle} />
        )}
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-10 gap-4">
          <div className="relative w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center ring-8 ring-emerald-50/60 dark:ring-emerald-900/10">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 text-center">
            {translate("Registration Submitted")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center max-w-xs">
            {isFamilyMode
              ? translate(
                  "The family member's registration has been submitted and is pending approval.",
                )
              : translate(
                  "Your Kariah registration has been submitted and is pending approval.",
                )}
          </p>
          <Button
            className="mt-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
            onClick={() => {
              setIsSubmitted(false);
              reset();
              setSelectedState("");
              handleReset();
            }}
          >
            {translate("Register Another")}
          </Button>
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => navigate(createPageUrl("MyKariahMosques"))}
          >
            {translate("Enrolled Mosques")}
          </Button>
        </div>

        {isQrView && <AppDownloadFooter />}
      </div>
    );
  }

  // Family mode needs the account's own (main) registration first, and room
  // under the 10-member cap; the server enforces both, this just says so early.
  const familyGate = !isFamilyMode
    ? null
    : !isGoogleSignedIn ||
        myKariah.error?.message === GOOGLE_SESSION_EXPIRED ||
        myKariah.error?.data?.code === "FORBIDDEN"
      ? "signin"
      : myKariah.isLoading
        ? "loading"
        : myKariah.isSuccess && !myKariah.data
          ? "nomain"
          : (myKariah.data?.family?.length ?? 0) >= MAX_FAMILY_MEMBERS
            ? "full"
            : null;

  if (familyGate) {
    const gateContent = {
      signin: {
        message: translate("Please sign in with Google to continue."),
        action: (
          <Button
            onClick={() => setSignInOpen(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
          >
            {translate("Sign in with Google")}
          </Button>
        ),
      },
      nomain: {
        message: translate(
          "Please register yourself as a Kariah member before adding family members.",
        ),
        action: (
          <Button
            onClick={() => navigate(createPageUrl("UserKariahRegistration"))}
            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl"
          >
            {translate("Register as Kariah Member")}
          </Button>
        ),
      },
      full: {
        message: translate(
          "You can register up to {max} family members.",
        ).replace("{max}", String(MAX_FAMILY_MEMBERS)),
        action: (
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={() => navigate(createPageUrl("MyKariahMosques"))}
          >
            {translate("Enrolled Mosques")}
          </Button>
        ),
      },
    }[familyGate];

    return (
      <div className="min-h-screen flex flex-col">
        <BackNavigation title={pageTitle} />
        {familyGate === "loading" ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center gap-4 py-14 px-6">
            <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
              <Users className="w-8 h-8 text-emerald-500" aria-hidden="true" />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
              {gateContent.message}
            </p>
            {gateContent.action}
          </div>
        )}
        <GoogleSignInDialog
          open={signInOpen}
          onOpenChange={setSignInOpen}
          message={translate("Please sign in with Google to continue.")}
          onLoginSuccess={() => setIsGoogleSignedIn(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isQrView
          ? "bg-gradient-to-b from-emerald-50/40 via-white to-white dark:from-emerald-950/10 dark:via-slate-900 dark:to-slate-900"
          : ""
      }`}
    >
      {isQrView ? (
        <QrHeader
          title={translate("Kariah Registration")}
          subtitle={translate(
            "Register or check your membership status with your local mosque Kariah.",
          )}
        />
      ) : (
        <BackNavigation
          title={pageTitle}
          rightAction={
            // registered accounts: their own + family statuses live there
            hasMainMember && (
              <button
                type="button"
                onClick={() => navigate(createPageUrl("MyKariahMosques"))}
                aria-label={translate("Enrolled Mosques")}
                title={translate("Enrolled Mosques")}
                className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border border-emerald-100 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 active:opacity-80"
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )
          }
        />
      )}

      <div
        className={`flex-1 max-w-2xl mx-auto w-full px-4 py-4 space-y-6 lg:px-0 ${
          // xl: once registering, the check summary sits left and the form right
          isRegistering
            ? "xl:max-w-5xl xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:gap-6 xl:items-start xl:space-y-0"
            : ""
        }`}
      >
        {/* contents: no box on phones; a column on xl */}
        <div className="contents space-y-6 xl:block xl:sticky xl:top-6">
        {!isQrView && (
          <p className="text-xs text-slate-500 dark:text-slate-400 -mb-2">
            {isFamilyMode
              ? translate("Register a family member under your Kariah membership.")
              : translate("Register as a member of your local mosque Kariah")}
          </p>
        )}

        {/* found: approval progress (Menunggu -> Diluluskan); else Semak -> Daftar */}
        {foundMember ? (
          <StepIndicator
            labels={[translate("Pending"), translate("Approved")]}
            active={foundMember.isapproved ? 2 : 1}
          />
        ) : (
          <StepIndicator
            labels={[translate("Check"), translate("Register")]}
            active={isRegistering ? 2 : 1}
          />
        )}

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-4 space-y-4">
          <SectionTitle
            action={
              hasSearched && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="shrink-0 flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 rounded-lg px-2 py-1 -my-1 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 active:opacity-70"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {translate("Search Again")}
                </button>
              )
            }
          >
            {translate("Check Registration Status")}
          </SectionTitle>

          {hasSearched && (
            <div className="flex items-start gap-3 animate-in fade-in duration-300 motion-reduce:animate-none">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 break-words">
                  {searchedMosqueName || "-"}
                </p>
                <p className="text-xs text-slate-400">
                  {selectedState && `${selectedState} · `}
                  <span className="whitespace-nowrap">
                    {formatIcDisplay(searchedIc)}
                  </span>
                </p>
              </div>
            </div>
          )}

          {/* kept mounted (only hidden) after a search so the form keeps state/mosque/IC */}
          <div
            className={
              hasSearched
                ? "hidden"
                : "space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0"
            }
          >
          <p className="text-xs text-slate-400 -mt-2 lg:col-span-2">
            {isFamilyMode
              ? translate(
                  "Select the family member's state and mosque, then enter their IC number to check if they're already registered.",
                )
              : translate(
                  "Select your state and mosque, then enter your IC number to check if you're already registered.",
                )}
          </p>

          <SelectForm
            name="state"
            control={control}
            label={translate("State")}
            placeholder={translate("Select state")}
            options={STATES_MY}
            required
            errors={errors}
            disabled={hasSearched}
            onValueChange={(val) => {
              setSelectedState(val);
              setValue("mosqueId", "");
            }}
          />

          <Select2Form
            name="mosqueId"
            control={control}
            label={translate("Mosque")}
            required
            options={mosques.map((m) => ({
              value: String(m.id),
              label: m.name,
            }))}
            errors={errors}
            disabled={!selectedState || hasSearched}
            loading={mosqueLoading}
            disabledMessage={
              !selectedState ? translate("Select state first") : undefined
            }
            placeholder={translate("Search mosque...")}
            searchPlaceholder={translate("Search mosque...")}
            emptyMessage={translate("No mosque found")}
            noSelectionMessage={
              !selectedState
                ? translate("Please select a state to see available mosques")
                : undefined
            }
          />

          <TextInputForm
            name="icnumber"
            control={control}
            label={translate("IC Number")}
            required
            errors={errors}
            isICNumber
            disabled={hasSearched}
            placeholder="000000-00-0000"
          />

          <Button
            type="button"
            onClick={handleSearch}
            disabled={searchQuery.isFetching}
            className="w-full h-11 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold text-sm lg:self-end lg:h-9"
          >
            {searchQuery.isFetching ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Search className="w-4 h-4 mr-2" />
            )}
            {translate("Search")}
          </Button>
          </div>
        </div>

        {hasSearched && foundMember && (
          <div
            className={`bg-white dark:bg-slate-800 rounded-2xl border shadow-sm p-4 space-y-3 ${REVEAL} ${foundMember.isapproved ? "border-emerald-100 dark:border-emerald-800" : "border-amber-100 dark:border-amber-800"}`}
          >
            <div className="flex items-center gap-2">
              {foundMember.isapproved ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              ) : (
                <Clock className="w-5 h-5 text-amber-500" />
              )}
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {foundMember.isapproved
                  ? translate(isFamilyMode ? "Already Registered" : "You're Already Registered")
                  : translate("Registration Pending Approval")}
              </p>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {foundMember.isapproved
                ? translate(
                    "This IC number is already registered as a Kariah member.",
                  )
                : translate(
                    isFamilyMode
                      ? "A Kariah registration for this IC number is pending approval."
                      : "Your Kariah registration has been submitted and is pending approval.",
                  )}
            </p>

            <div className="space-y-2 border-t border-slate-100 dark:border-slate-700 pt-3">
              <InfoRow
                label={translate("IC Number")}
                value={formatIcDisplay(searchedIc)}
              />
              <InfoRow
                label={translate("Mosque")}
                value={foundMember.mosque?.name || "-"}
              />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadSlip}
              disabled={isGeneratingSlip}
              className="w-full h-11 rounded-xl"
            >
              {isGeneratingSlip ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4 mr-2" aria-hidden="true" />
              )}
              {translate("Download Registration Slip")}
            </Button>
          </div>
        )}
        </div>

        {isRegistering && (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className={`bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-4 space-y-4 ${REVEAL}`}
          >
              <SectionTitle>
                {translate(
                  isFamilyMode ? "Family Member Information" : "Personal Information",
                )}
              </SectionTitle>

              {registerForToggle}

              <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl px-3 py-2.5">
                <Info className="w-4 h-4 mt-px shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  {translate(
                    "No registration found for this IC number. Please complete the form below to register.",
                  )}
                </p>
              </div>

              {isFamilyMode && (
                <SelectForm
                  name="relationship"
                  control={control}
                  label={translate("Relationship")}
                  placeholder={translate("Select relation")}
                  options={Object.entries(FAMILY_RELATION_LABEL_KEYS).map(
                    ([value, labelKey]) => ({ value, label: translate(labelKey) }),
                  )}
                  required
                  errors={errors}
                />
              )}

              <TextInputForm
                name="fullname"
                control={control}
                label={translate("Full Name")}
                required
                errors={errors}
                placeholder={translate("As per IC")}
              />

              {/* lg: phone | email side by side; contents + mt-4 keeps phones identical */}
              <div className="contents [&>*]:mt-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:[&>*]:mt-0">
              <TextInputForm
                name="phone"
                control={control}
                label={translate("Phone Number")}
                required
                errors={errors}
                isPhone
                placeholder="0123456789"
              />

              <TextInputForm
                name="email"
                control={control}
                label={translate("Email")}
                errors={errors}
                isEmail
                placeholder="email@example.com"
              />
              </div>

              <TextInputForm
                name="address"
                control={control}
                label={translate("Address")}
                errors={errors}
                isTextArea
                rows={3}
                placeholder={translate("Street, Area, City")}
              />

              {/* PDPA: someone else's personal data, so their permission is confirmed */}
              {isFamilyMode && (
                <Controller
                  name="consent"
                  control={control}
                  rules={{
                    validate: (v) =>
                      v === true ||
                      translate("Please confirm you have this person's permission."),
                  }}
                  render={({ field }) => (
                    <div className="space-y-1">
                      <div className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-600 px-3 py-3">
                        <Checkbox
                          id="kariah-family-consent"
                          checked={!!field.value}
                          onCheckedChange={(val) => field.onChange(val === true)}
                          aria-invalid={!!errors.consent}
                          aria-describedby={
                            errors.consent ? "kariah-family-consent-error" : undefined
                          }
                          className="mt-0.5"
                        />
                        <label
                          htmlFor="kariah-family-consent"
                          className="text-sm text-slate-700 dark:text-slate-200 leading-snug"
                        >
                          {translate(
                            "I confirm I have this person's permission to register them.",
                          )}
                          <span className="text-red-500 ml-1">*</span>
                        </label>
                      </div>
                      {errors.consent && (
                        <p
                          id="kariah-family-consent-error"
                          className="text-sm text-red-500"
                        >
                          {errors.consent.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              )}

            <Button
              type="submit"
              disabled={isSubmitting || registerMutation.isPending}
              className="w-full h-11 mt-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold text-sm"
            >
              {(isSubmitting || registerMutation.isPending) && (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              )}
              {translate("Submit Registration")}
            </Button>
            {!isGoogleSignedIn && (
              <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                {translate(
                  "You will be asked to sign in with Google before your registration is sent.",
                )}
              </p>
            )}
          </form>
        )}
      </div>

      <GoogleSignInDialog
        open={signInOpen}
        onOpenChange={setSignInOpen}
        message={translate(
          "Please sign in with Google to submit your Kariah registration.",
        )}
        onLoginSuccess={handleGoogleSignedIn}
      />

      {isQrView && <AppDownloadFooter />}
    </div>
  );
}