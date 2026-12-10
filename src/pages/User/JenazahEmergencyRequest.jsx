// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import TextInputForm from "@/components/forms/TextInputForm";
import SelectForm from "@/components/forms/SelectForm";
import Select2Form from "@/components/forms/Select2Form";
import FileUploadForm from "@/components/forms/FileUploadForm";
import MultipleFileUploadForm from "@/components/forms/MultipleFileUploadForm";
import { appendCurrentUserToFormData, apiUrl } from "@/utils";
import BackNavigation from "@/components/BackNavigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  CheckCircle2,
  Loader2,
  Building2,
  XCircle,
  AlertTriangle,
  MapPin,
  Download,
  CreditCard,
  ListChecks,
} from "lucide-react";
import { trpcClient } from "@/utils/trpc";
import {
  useGetMosquesByState,
  useSearchDeathCharityMemberByIcNumber,
} from "@/mutations/useDeathCharityMemberMutations";
import { useJenazahCaseMutations } from "@/mutations/useJenazahCaseMutations";
import { showApiError, showSuccess } from "@/components/ToastrNotification";
import {
  CARE_SCENARIOS,
  STATES_MY,
  JenazahCaseStatus,
  getCareScenarioKind,
} from "@/utils/enums";
import { useLocationContext } from "@/providers/LocationProvider";
import { defaultJenazahRequestField } from "@/utils/defaultformfields";
import { translate } from "@/utils/translations";
import { getStoredGoogleUser } from "@/utils/auth";
import { formatRM } from "@/utils/helpers";
import { generateJenazahCasePdf } from "@/components/PDF/JenazahCase";
import { useAccountPhone } from "@/components/SavePhonePrompt";

const toDateInputValue = (d) => d.toISOString().split("T")[0];

function getCareScenarioDetailsPlaceholder(careScenario) {
  const kind = getCareScenarioKind(careScenario);
  if (kind === "home") {
    return translate("e.g. Next to En Ibrahim's house, Taman Bahagia");
  }
  if (kind === "hospital") {
    return translate("e.g. Hospital Kuala Lumpur, Ward 5");
  }
  return translate("Any additional details (optional)");
}

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.myces.qubur&pcampaignid=web_share";
const APP_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.myces.qubur&pcampaignid=web_share";

function QrHeader({ subtitle }) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-emerald-50/50 to-transparent dark:from-emerald-950/40 dark:via-emerald-950/10 pt-8 pb-6">
      <div className="pointer-events-none absolute left-1/2 top-[-90px] -translate-x-1/2 w-72 h-72 rounded-full bg-emerald-200/40 dark:bg-emerald-800/20 blur-3xl" />
      <div className="relative px-4 max-w-lg mx-auto w-full flex flex-col items-center text-center gap-2.5">
        <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/25">
          <Building2 className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">
          {translate("Funeral Management Application")}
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

export default function JenazahEmergencyRequest() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const mosqueFromNav = location.state?.mosque ?? null;
  const isMosqueLocked = !!mosqueFromNav;
  const [mosque, setMosque] = useState(mosqueFromNav);
  const { userState } = useLocationContext();
  const urlParamType = searchParams.get("type");
  const isQrView = urlParamType === "qr";

  const {
    control: pickerControl,
    watch: watchPicker,
    setValue: setPickerValue,
  } = useForm({ defaultValues: { state: "", mosqueId: "" } });

  useEffect(() => {
    if (userState && STATES_MY.includes(userState)) {
      setPickerValue("state", userState);
    }
  }, [userState, setPickerValue]);

  const pickerState = watchPicker("state");
  const pickerMosqueId = watchPicker("mosqueId");

  const { mosques: pickerMosques = [], isLoading: pickerMosqueLoading } =
    useGetMosquesByState(
      { state: pickerState || null, canArrangeFuneral: true },
      { enabled: !isMosqueLocked },
    );

  useEffect(() => {
    if (!pickerMosqueId) return;
    const picked = pickerMosques.find((m) => String(m.id) === pickerMosqueId);
    if (picked) setMosque(picked);
  }, [pickerMosqueId, pickerMosques]);

  const [fullMosque, setFullMosque] = useState(null);
  useEffect(() => {
    if (!mosque?.id) {
      setFullMosque(null);
      return;
    }
    let cancelled = false;
    trpcClient.mosque.getMosqueById
      .query({ id: mosque.id })
      .then((data) => {
        if (!cancelled) setFullMosque(data);
      })
      .catch(() => {
        if (!cancelled) setFullMosque(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mosque?.id]);

  const handleChangeMosque = () => {
    setMosque(null);
    setPickerValue("mosqueId", "");
    setPageStep(1);
    setSearchedIc("");
    setMemberResult(undefined);
    setExistingCase(null);
    setProceedDespitePending(false);
    setProceedDespiteDeceased(false);
    reset({
      ...defaultJenazahRequestField,
      burialdate: watch("burialdate"),
      careScenarioOther: watch("careScenarioOther"),
      careScenarioDetails: watch("careScenarioDetails"),
    });
  };

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    trigger,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: defaultJenazahRequestField,
  });

  const icSearch = watch("icSearch");
  const burialdate = watch("burialdate");

  // heir phone pre-fill from the signed-in Google account (database)
  const { phone: accountPhone } = useAccountPhone();
  useEffect(() => {
    if (accountPhone && !watch("heirphoneno")) setValue("heirphoneno", accountPhone);
  }, [accountPhone]);

  const [pageStep, setPageStep] = useState(1);
  const [isOutOfArea, setIsOutOfArea] = useState(null);
  const [careScenario, setCareScenario] = useState(null);
  const [searchedIc, setSearchedIc] = useState("");
  const [currentCoords, setCurrentCoords] = useState(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [submittedCase, setSubmittedCase] = useState(null);

  const [isFamilyOfKariah, setIsFamilyOfKariah] = useState(false);
  const [searchedFamilyKariahIc, setSearchedFamilyKariahIc] = useState("");
  const [familyKariahManualName, setFamilyKariahManualName] = useState("");

  const familyKariahIcSearch = watch("familyKariahIcSearch");

  const familyKariahQuery = useSearchDeathCharityMemberByIcNumber(
    { icnumber: searchedFamilyKariahIc, mosqueId: mosque?.id },
    { enabled: !!searchedFamilyKariahIc, staleTime: 0 },
  );
  const familyKariahMember = familyKariahQuery.data ?? null;
  const isFamilyKariahSearching = familyKariahQuery.isFetching;
  const hasFamilyKariahSearched = !!searchedFamilyKariahIc;

  const handleSearchFamilyKariahIc = () => {
    const ic = (familyKariahIcSearch ?? "").replace(/-/g, "").trim();
    if (!ic) return;
    setSearchedFamilyKariahIc(ic);
  };

  const handleToggleFamilyOfKariah = () => {
    setIsFamilyOfKariah((prev) => {
      const next = !prev;
      if (!next) {
        setValue("familyKariahIcSearch", "");
        setSearchedFamilyKariahIc("");
        setFamilyKariahManualName("");
      }
      return next;
    });
  };

  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      showApiError({
        message: translate("This device does not support location sharing."),
      });
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCurrentCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setFetchingLocation(false);
        showSuccess(translate("GPS location shared successfully."));
      },
      () => {
        setFetchingLocation(false);
        showApiError({
          message: translate("Unable to get current location."),
        });
      },
    );
  };

  const handleFileUpload = async (file, bucketName) => {
    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);
      appendCurrentUserToFormData(formDataUpload);
      const res = await fetch(apiUrl(`/api/upload/${bucketName}`), {
        method: "POST",
        body: formDataUpload,
      });
      if (!res.ok) {
        showApiError({ message: translate("Failed to upload file") });
        return null;
      }
      const data = await res.json();
      showSuccess(translate("File uploaded successfully"));
      return data.file_url;
    } catch {
      showApiError({ message: translate("Failed to upload file") });
      return null;
    }
  };

  const [memberResult, setMemberResult] = useState(undefined);
  const [existingCase, setExistingCase] = useState(null);
  const [proceedDespitePending, setProceedDespitePending] = useState(false);
  const [proceedDespiteDeceased, setProceedDespiteDeceased] = useState(false);

  const searchQuery = useSearchDeathCharityMemberByIcNumber(
    { icnumber: searchedIc, mosqueId: mosque?.id, searchCase: true },
    { enabled: !!searchedIc, staleTime: 0 },
  );

  const isCaseApproved =
    existingCase?.status === JenazahCaseStatus.ONGOING ||
    existingCase?.status === JenazahCaseStatus.CLOSED;
  const isCaseBlocking =
    !!existingCase && !isCaseApproved && !proceedDespitePending;
  const isDeceasedBlocking =
    !!memberResult?.isdeceased && !proceedDespiteDeceased;

  const { createJenazahCase: createCase } = useJenazahCaseMutations();

  useEffect(() => {
    if (!searchedIc) return;
    if (searchQuery.isFetching) return;

    const result = searchQuery.data;
    const member = result?.member ?? null;

    setExistingCase(result?.existingCase ?? null);

    if (member) {
      setMemberResult(member);
      setValue("fullname", member.fullname ?? "");
      setValue("icnumber", member.icnumber ?? "");
      setValue("phone", "");
      // The deceased is already a registered Kariah member, so the
      // "family member of a Kariah member" fields are hidden — clear any
      // stale values so they don't get silently submitted.
      setIsFamilyOfKariah(false);
      setValue("familyKariahIcSearch", "");
      setSearchedFamilyKariahIc("");
      setFamilyKariahManualName("");
    } else {
      setMemberResult(null);
      setValue("icnumber", searchedIc);
      setValue("fullname", "");
      setValue("phone", "");
    }
  }, [searchQuery.data, searchQuery.isFetching, searchedIc]);

  const didMountIcSearch = useRef(false);
  useEffect(() => {
    if (!didMountIcSearch.current) {
      didMountIcSearch.current = true;
      return;
    }
    setMemberResult(undefined);
    setExistingCase(null);
    setProceedDespitePending(false);
    setProceedDespiteDeceased(false);
    setSearchedIc("");
    setValue("fullname", "");
    setValue("icnumber", "");
    setValue("phone", "");
    setValue("heirname", "");
    setValue("heirphoneno", accountPhone || "");
    setValue("causeofdeath", "");
    setValue("userremarks", "");
    setValue("deathconfirmationphotourl", "");
    setValue("policereportphotourl", "");
    setValue("supportingphotourl", "");
  }, [icSearch]);

  const handleContinueDespitePending = () => {
    setProceedDespitePending(true);
    if (!memberResult) {
      setValue("fullname", existingCase?.details?.deceasedFullname ?? "");
      setValue("heirname", existingCase?.details?.heirname ?? "");
      setValue("causeofdeath", existingCase?.details?.causeofdeath ?? "");
    }
  };

  const handleSearch = () => {
    const ic = (icSearch ?? "").replace(/-/g, "").trim();
    if (!ic) return;
    setMemberResult(undefined);
    setExistingCase(null);
    setProceedDespitePending(false);
    setProceedDespiteDeceased(false);
    setSearchedIc(ic);
  };

  const handleContinueDespiteDeceased = () => {
    setProceedDespiteDeceased(true);
  };

  const handleNextStep = async () => {
    if (isOutOfArea === null) {
      showApiError({
        message: translate("Please answer the incident location question."),
      });
      return;
    }
    if (!careScenario) {
      showApiError({
        message: translate("Please select the funeral management location."),
      });
      return;
    }
    if (careScenario === "other") {
      const valid = await trigger("careScenarioOther");
      if (!valid) {
        showApiError({
          message: translate(
            "Please specify the funeral management procedure.",
          ),
        });
        return;
      }
    }
    const validDate = await trigger("burialdate");
    if (!validDate) {
      showApiError({ message: translate("Please specify the burial date.") });
      return;
    }
    setPageStep(2);
  };

  const handleNextFromStep2 = async () => {
    const valid = await trigger([
      "fullname",
      "heirname",
      "heirphoneno",
      "causeofdeath",
      "deathconfirmationphotourl",
      "policereportphotourl",
    ]);
    if (!valid) return;
    setPageStep(3);
  };

  const onInvalid = (formErrors) => {
    if (formErrors.burialdate || formErrors.careScenarioOther) {
      showApiError({
        message: translate(
          "Please complete the location & procedure information.",
        ),
      });
      setPageStep(1);
      return;
    }
    if (Object.keys(formErrors).length > 0) {
      showApiError({
        message: translate("Please complete the required fields."),
      });
      setPageStep(2);
    }
  };

  const onSubmit = (data) => {
    if (isCaseApproved) {
      showApiError({
        message: translate(
          "This IC number already has an approved funeral case. A new application cannot be submitted.",
        ),
      });
      return;
    }
    if (isCaseBlocking) {
      showApiError({
        message: translate(
          "An application for this IC number has already been submitted and is awaiting approval.",
        ),
      });
      return;
    }
    if (isDeceasedBlocking) {
      showApiError({
        message: translate(
          "This person is already recorded as deceased. Please confirm before submitting.",
        ),
      });
      return;
    }
    if (isOutOfArea === null) {
      showApiError({
        message: translate("Please answer the incident location question."),
      });
      setPageStep(1);
      return;
    }
    if (!careScenario) {
      showApiError({
        message: translate("Please select the funeral management location."),
      });
      setPageStep(1);
      return;
    }
    if (careScenario === "other" && !data.careScenarioOther?.trim()) {
      showApiError({
        message: translate("Please specify the funeral management procedure."),
      });
      setPageStep(1);
      return;
    }
    if (!data.burialdate) {
      showApiError({ message: translate("Please specify the burial date.") });
      setPageStep(1);
      return;
    }
    if (!data.deathconfirmationphotourl && !data.policereportphotourl) {
      showApiError({
        message: translate(
          "Please upload either the Death Confirmation or the Police Report.",
        ),
      });
      setPageStep(2);
      return;
    }

    const details = {
      deceasedFullname: data.fullname,
      deceasedIcnumber: data.icnumber,
      deceasedPhone: data.phone,
      causeofdeath: data.causeofdeath?.trim() || null,
      isKariahMember: !!memberResult,
      isOutOfArea: !!isOutOfArea,
      careScenario,
      careScenarioOther:
        careScenario === "other" ? data.careScenarioOther?.trim() : null,
      careScenarioDetails:
        careScenario !== "other" ? data.careScenarioDetails?.trim() || null : null,
      burialDate: data.burialdate,
      burialTime: data.burialtime || null,
      burialTimeNote: data.burialtimenote?.trim() || null,
      pickupLat: currentCoords?.lat ?? null,
      pickupLng: currentCoords?.lng ?? null,
      heirname: data.heirname?.trim() || null,
      heirphoneno: data.heirphoneno?.trim() || null,
      isFamilyOfKariah,
      familyKariahMemberName: isFamilyOfKariah
        ? familyKariahMember?.fullname || familyKariahManualName?.trim() || null
        : null,
      familyKariahMemberIc: isFamilyOfKariah
        ? familyKariahMember?.icnumber || searchedFamilyKariahIc || null
        : null,
    };

    const googleUser = getStoredGoogleUser();

    createCase.mutate(
      {
        mosqueId: mosque?.id ?? null,
        kariahmemberid: memberResult?.id ?? null,
        details,
        userremarks: data.userremarks?.trim() || null,
        deathconfirmationphotourl: data.deathconfirmationphotourl || null,
        policereportphotourl: data.policereportphotourl || null,
        supportingphotourl: data.supportingphotourl || null,
        googleuserId: googleUser?.id ?? null,
      },
      {
        onSuccess: (savedCase) => {
          showSuccess(translate("Funeral case application has been submitted."));
          setSubmittedCase({
            referenceno: savedCase?.referenceno,
            fullname: data.fullname,
            icnumber: data.icnumber,
            phone: data.phone,
            heirname: data.heirname,
            heirphoneno: data.heirphoneno,
            burialdate: data.burialdate,
            burialtime: data.burialtime,
            burialtimenote: data.burialtimenote,
            mosqueName: mosque?.name,
            mosqueAddress: mosque?.address,
            jenazahPayment: fullMosque?.jenazahmanagementpayment ?? null,
            graveRules: fullMosque?.organisation?.canmanagegrave
              ? (fullMosque?.organisation?.graverules ?? null)
              : null,
          });
        },
      },
    );
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!submittedCase) return;
    setIsGeneratingPdf(true);
    try {
      await generateJenazahCasePdf(submittedCase);
    } catch {
      showApiError({ message: translate("Failed to generate PDF.") });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const isSearching = searchQuery.isFetching;
  const hasSearched = searchedIc !== "";

  if (submittedCase) {
    return (
      <div
        className={`min-h-screen flex flex-col ${
          isQrView
            ? "bg-gradient-to-b from-emerald-50/40 via-white to-white dark:from-emerald-950/10 dark:via-slate-900 dark:to-slate-900"
            : ""
        }`}
      >
        {isQrView ? (
          <QrHeader />
        ) : (
          <BackNavigation title={translate("Funeral Management Application")} />
        )}

        <div className="flex-1 px-4 max-w-lg mx-auto w-full flex flex-col items-center text-center gap-4 pt-4 pb-10">
          <div className="relative w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center ring-8 ring-emerald-50/60 dark:ring-emerald-900/10">
            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {translate("Application Submitted Successfully")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
            {translate(
              "Your funeral management application has been received and is being processed by the mosque.",
            )}
          </p>

          <div className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl px-4 py-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
              {translate("Reference No")}
            </p>
            <p className="text-lg font-bold font-mono tracking-widest text-emerald-600 dark:text-emerald-400">
              {submittedCase.referenceno}
            </p>
          </div>

          <p className="text-xs text-slate-400 dark:text-slate-500">
            {translate(
              "Please save this reference number to check your application status.",
            )}
          </p>

          <div className="w-full flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2.5 text-left">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {translate(
                "Please bring a softcopy of the Death Confirmation letter and Police Report along with any related supporting documents when you go to the mosque",
              )}
            </p>
          </div>

          {submittedCase.jenazahPayment?.length > 0 && (
            <div className="w-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden text-left">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                  {translate("Jenazah Management Payment")}
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {submittedCase.jenazahPayment.map((p, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between px-4 py-2 text-sm"
                  >
                    <span className="text-slate-600 dark:text-slate-300">
                      {p.item}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {formatRM(p.price)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-4 py-2.5 text-sm font-bold bg-emerald-50 dark:bg-emerald-900/20">
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {translate("Total")}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {formatRM(
                      submittedCase.jenazahPayment.reduce(
                        (sum, p) => sum + (Number(p.price) || 0),
                        0,
                      ),
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          {submittedCase.graveRules?.length > 0 && (
            <div className="w-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl overflow-hidden text-left">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40">
                <ListChecks className="w-4 h-4 text-emerald-600" />
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                  {translate("Grave Placement Rules")}
                </p>
              </div>
              <ul className="p-4 space-y-2">
                {submittedCase.graveRules.map((rule, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                  >
                    <span className="text-emerald-600 font-semibold shrink-0">
                      {i + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="w-full flex flex-col gap-2 pt-2">
            <Button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              {translate("Download PDF")}
            </Button>
            {!isQrView && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => navigate("/")}
              >
                {translate("Back")}
              </Button>
            )}
          </div>
        </div>

        {isQrView && <AppDownloadFooter />}
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen flex flex-col pb-2 ${
        isQrView
          ? "bg-gradient-to-b from-emerald-50/40 via-white to-white dark:from-emerald-950/10 dark:via-slate-900 dark:to-slate-900"
          : ""
      }`}
    >
      {isQrView ? (
        <QrHeader
          subtitle={translate(
            "Submit an emergency funeral request to the mosque in a few steps.",
          )}
        />
      ) : (
        <BackNavigation title={translate("Funeral Management Application")} />
      )}

      {/* xl: form left, step progress + reminder right (contents = no box on phones) */}
      <div className="contents xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-8 xl:items-start xl:max-w-5xl xl:mx-auto xl:w-full">
      <form
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        className="flex-1 px-4 space-y-5 max-w-lg mx-auto w-full pt-3 lg:flex-none lg:max-w-2xl lg:p-6 lg:bg-white lg:dark:bg-slate-800 lg:rounded-2xl lg:border lg:border-slate-100 lg:dark:border-slate-700 lg:shadow-sm xl:max-w-none xl:mx-0"
      >
        {isMosqueLocked ? (
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2.5 space-y-0.5">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1">
              <Building2 className="w-3 h-3" /> {translate("Selected Mosque")}
            </p>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {mosque.name}
            </p>
            {mosque.address && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mosque.address}
              </p>
            )}
          </div>
        ) : mosque ? (
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide flex items-center gap-1">
                  <Building2 className="w-3 h-3" />{" "}
                  {translate("Selected Mosque")}
                </p>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {mosque.name}
                </p>
                {mosque.address && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {mosque.address}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleChangeMosque}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 shrink-0"
              >
                {translate("Change")}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2.5 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {translate(
                  "Select a state and mosque that provides funeral management services to proceed with the application.",
                )}
              </p>
            </div>

            <SelectForm
              name="state"
              control={pickerControl}
              label={translate("State")}
              placeholder={translate("Select state")}
              options={STATES_MY}
              onValueChange={() => setPickerValue("mosqueId", "")}
            />

            <Select2Form
              name="mosqueId"
              control={pickerControl}
              label={translate("Mosque")}
              options={pickerMosques.map((m) => ({
                value: String(m.id),
                label: m.name,
              }))}
              disabled={!pickerState}
              loading={pickerMosqueLoading}
              disabledMessage={translate("Select state first")}
              placeholder={translate("Search mosque...")}
              searchPlaceholder={translate("Search mosque...")}
              emptyMessage={translate(
                "No mosque available for funeral management in this state",
              )}
            />
          </div>
        )}

        {mosque && pageStep === 1 && (
          <>
            <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
              {translate("Location & Procedure")}
            </h3>

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-1">
                {translate("Incident Location")}
                <span className="text-red-500 ml-1">*</span>
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {translate(
                  "Did the death occur outside the state or district of this mosque?",
                )}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsOutOfArea(false)}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    isOutOfArea === false
                      ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-600 dark:text-emerald-400"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {translate("Within Kariah Area")}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOutOfArea(true)}
                  className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    isOutOfArea === true
                      ? "border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:border-amber-600 dark:text-amber-400"
                      : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {translate("Outside state/district")}
                </button>
              </div>
            </div>

            {isOutOfArea !== null && (
              <>
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-1">
                    {translate("GPS Location")}
                    <span className="text-slate-400 dark:text-slate-500 ml-1 normal-case tracking-normal font-normal">
                      ({translate("Optional")})
                    </span>
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {translate(
                      "Share your GPS location so the mosque can locate the deceased more accurately.",
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleShareLocation}
                    disabled={fetchingLocation}
                    className="w-full"
                  >
                    {fetchingLocation ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <MapPin className="w-4 h-4 mr-2" />
                    )}
                    {fetchingLocation
                      ? translate("Getting location...")
                      : currentCoords
                        ? translate("Share Current Location Again")
                        : translate("Share Current Location")}
                  </Button>
                  {currentCoords && (
                    <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        {translate("Location shared:")}{" "}
                        {currentCoords.lat.toFixed(5)},{" "}
                        {currentCoords.lng.toFixed(5)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-1">
                    {translate("Funeral Management")}
                    <span className="text-red-500 ml-1">*</span>
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {translate(
                      "Where is the deceased currently, and where will the bathing and prayer take place?",
                    )}
                  </p>
                  <Select
                    value={careScenario ?? ""}
                    onValueChange={setCareScenario}
                  >
                    <SelectTrigger className="dark:border-slate-600 dark:bg-slate-700">
                      <SelectValue
                        placeholder={translate("Select funeral management")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {CARE_SCENARIOS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {careScenario === "other" ? (
                    <TextInputForm
                      name="careScenarioOther"
                      control={control}
                      label={translate("Specify the procedure")}
                      isTextArea
                      rows={2}
                      required
                      errors={errors}
                      placeholder={translate(
                        "Describe the location, bathing, and prayer arrangements",
                      )}
                    />
                  ) : (
                    <TextInputForm
                      name="careScenarioDetails"
                      control={control}
                      label={translate("Additional Details")}
                      isTextArea
                      rows={2}
                      errors={errors}
                      placeholder={getCareScenarioDetailsPlaceholder(
                        careScenario,
                      )}
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-1">
                    {translate("Burial Date")}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setValue("burialdate", toDateInputValue(new Date()))
                      }
                      className={`flex-1 ${burialdate === toDateInputValue(new Date()) ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" : ""}`}
                    >
                      {translate("Today")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setValue(
                          "burialdate",
                          toDateInputValue(new Date(Date.now() + 86400000)),
                        )
                      }
                      className={`flex-1 ${burialdate === toDateInputValue(new Date(Date.now() + 86400000)) ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20" : ""}`}
                    >
                      {translate("Tomorrow")}
                    </Button>
                  </div>
                  <TextInputForm
                    name="burialdate"
                    control={control}
                    label={translate("Or pick another date")}
                    isDate
                    required
                    errors={errors}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <TextInputForm
                      name="burialtime"
                      control={control}
                      label={translate("Burial Time")}
                      isTime
                      errors={errors}
                    />
                    <TextInputForm
                      name="burialtimenote"
                      control={control}
                      label={translate("Or Describe the Time")}
                      placeholder={translate(
                        "e.g. Selepas Maghrib, Selepas Isyak",
                      )}
                      errors={errors}
                    />
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {mosque && pageStep === 2 && (
          <>
            <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
              {translate("Deceased Details")}
            </h3>

            <div className="space-y-1.5">
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <TextInputForm
                    name="icSearch"
                    control={control}
                    label={translate("Search Kariah Member (IC No.)")}
                    isICNumber
                  />
                </div>
                <Button
                  type="button"
                  onClick={handleSearch}
                  disabled={
                    isSearching || !(icSearch ?? "").replace(/-/g, "").trim()
                  }
                  size="sm"
                  variant="outline"
                  className="h-10 px-3 mb-0.5"
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </Button>
              </div>

              {hasSearched && !isSearching && isCaseApproved && (
                <div className="flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded-lg px-3 py-2 mt-1">
                  <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                      {translate("Funeral Case Already Approved")}
                    </p>
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {translate(
                        "This IC number already has an approved funeral case. A new application cannot be submitted.",
                      )}
                    </p>
                    {existingCase?.referenceno && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-mono font-semibold">
                        {existingCase.referenceno}
                      </p>
                    )}
                  </div>
                </div>
              )}
              {hasSearched && !isSearching && isCaseBlocking && (
                <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg px-3 py-2 mt-1">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div>
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {translate("Existing Application")}
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        {translate(
                          "An application for this IC number has already been submitted and is awaiting approval.",
                        )}
                      </p>
                      {existingCase?.referenceno && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 font-mono font-semibold">
                          {existingCase.referenceno}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleContinueDespitePending}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      {translate("Continue to Submit Application")}
                    </Button>
                  </div>
                </div>
              )}
              {hasSearched &&
                !isSearching &&
                !isCaseApproved &&
                !isCaseBlocking &&
                isDeceasedBlocking && (
                  <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg px-3 py-2 mt-1">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div>
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          {translate("Person Already Recorded as Deceased")}
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-400">
                          {translate(
                            "This Kariah member is already recorded as deceased in the system. A funeral case may have already been processed for them.",
                          )}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleContinueDespiteDeceased}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {translate("Continue Anyway")}
                      </Button>
                    </div>
                  </div>
                )}
              {hasSearched &&
                !isSearching &&
                !isCaseApproved &&
                !isCaseBlocking &&
                !isDeceasedBlocking &&
                memberResult && (
                  <div className="flex items-start gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2 mt-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {translate("Kariah Member Found")}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-200">
                        {memberResult.fullname}
                      </p>
                      {memberResult.mosque?.name && (
                        <p className="text-xs text-slate-500">
                          {memberResult.mosque.name}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              {hasSearched &&
                !isSearching &&
                !isCaseApproved &&
                !isCaseBlocking &&
                memberResult === null && (
                  <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg px-3 py-2 mt-1">
                    <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      {translate(
                        "No Kariah member found. Please fill in the details below.",
                      )}
                    </p>
                  </div>
                )}
            </div>

            {hasSearched &&
              !isSearching &&
              !isCaseApproved &&
              !isCaseBlocking &&
              !isDeceasedBlocking && (
                <>
                  <TextInputForm
                    name="fullname"
                    control={control}
                    label={translate("Deceased Full Name")}
                    required
                    errors={errors}
                    placeholder={translate("Full name")}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <TextInputForm
                      name="heirname"
                      control={control}
                      label={translate("Next of Kin Name")}
                      required
                      placeholder={translate("Next of kin full name")}
                    />
                    <TextInputForm
                      name="heirphoneno"
                      control={control}
                      label={translate("Next of Kin Phone")}
                      isPhone
                      required
                      placeholder="0123456789"
                    />
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0">
                    {translate("Contact phone number for this application")}
                  </p>

                  <TextInputForm
                    name="causeofdeath"
                    control={control}
                    required
                    errors={errors}
                    label={translate("Cause of Death")}
                    placeholder={translate("Cause of death, if known")}
                  />

                  {!memberResult && (
                    <div className="space-y-2">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <Checkbox
                          checked={isFamilyOfKariah}
                          onCheckedChange={handleToggleFamilyOfKariah}
                          className="mt-0.5"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">
                          {translate(
                            "This jenazah is a family member of a registered Kariah member",
                          )}
                        </span>
                      </label>

                      {isFamilyOfKariah && (
                        <div className="pl-6 space-y-2">
                          <div className="flex gap-2 items-end">
                            <div className="flex-1">
                              <TextInputForm
                                name="familyKariahIcSearch"
                                control={control}
                                label={translate(
                                  "Registered Kariah Member's IC No.",
                                )}
                                isICNumber
                              />
                            </div>
                            <Button
                              type="button"
                              onClick={handleSearchFamilyKariahIc}
                              disabled={
                                isFamilyKariahSearching ||
                                !familyKariahIcSearch.replace(/-/g, "").trim()
                              }
                              size="sm"
                              variant="outline"
                              className="h-10 px-3 mb-0.5"
                            >
                              {isFamilyKariahSearching ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Search className="w-4 h-4" />
                              )}
                            </Button>
                          </div>

                          {hasFamilyKariahSearched &&
                            !isFamilyKariahSearching &&
                            familyKariahMember && (
                              <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-300 dark:border-emerald-700 rounded-lg px-3 py-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                                <p className="text-sm text-slate-700 dark:text-slate-200">
                                  {familyKariahMember.fullname}
                                </p>
                              </div>
                            )}

                          {hasFamilyKariahSearched &&
                            !isFamilyKariahSearching &&
                            !familyKariahMember && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg px-3 py-2">
                                  <XCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                                  <p className="text-xs text-amber-700 dark:text-amber-400">
                                    {translate(
                                      "No registered Kariah member found with this IC number.",
                                    )}
                                  </p>
                                </div>
                                <Input
                                  value={familyKariahManualName}
                                  onChange={(e) =>
                                    setFamilyKariahManualName(e.target.value)
                                  }
                                  placeholder={translate(
                                    "Registered Kariah Member's Name",
                                  )}
                                  className="h-10"
                                />
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}

                  <TextInputForm
                    name="userremarks"
                    control={control}
                    label={`${translate("Additional notes")} (${translate("Optional")})`}
                    isTextArea
                    rows={2}
                    placeholder={translate(
                      "Any additional information for the mosque",
                    )}
                  />

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-700 pb-1">
                      {translate("Documents")}
                    </p>
                    <FileUploadForm
                      name="deathconfirmationphotourl"
                      control={control}
                      label={translate("Death Confirmation")}
                      errors={errors}
                      accept="image/*,application/pdf"
                      isNeedPasteURL={false}
                      isShowList
                      bucketName="bucket-death-confirmation"
                      handleFileUpload={handleFileUpload}
                    />
                    <FileUploadForm
                      name="policereportphotourl"
                      control={control}
                      label={translate("Police Report")}
                      errors={errors}
                      accept="image/*,application/pdf"
                      isNeedPasteURL={false}
                      isShowList
                      bucketName="bucket-police-report"
                      handleFileUpload={handleFileUpload}
                    />
                    <MultipleFileUploadForm
                      name="supportingphotourl"
                      control={control}
                      label={`${translate("Supporting Documents")} (${translate("Optional")})`}
                      errors={errors}
                      accept="image/*,application/pdf"
                      bucketName="supporting-doc-jenazah-case"
                      handleFileUpload={handleFileUpload}
                    />
                  </div>
                </>
              )}
          </>
        )}

        {mosque && pageStep === 3 && (
          <>
            <h3 className="text-sm font-medium text-gray-700 border-b pb-2 dark:text-slate-200">
              {translate("Review & Confirmation")}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {translate(
                "Please review the funeral management payment and grave placement rules before submitting your application.",
              )}
            </p>

            {fullMosque?.jenazahmanagementpayment?.length > 0 && (
              <div className="rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                    {translate("Jenazah Management Payment")}
                  </p>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                  {fullMosque.jenazahmanagementpayment.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-4 py-2 text-sm"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {p.item}
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {formatRM(p.price)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-2.5 text-sm font-bold bg-emerald-50 dark:bg-emerald-900/20">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {translate("Total")}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {formatRM(
                        fullMosque.jenazahmanagementpayment.reduce(
                          (sum, p) => sum + (Number(p.price) || 0),
                          0,
                        ),
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {fullMosque?.organisation?.canmanagegrave &&
              fullMosque?.organisation?.graverules?.length > 0 && (
                <div className="rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/40">
                    <ListChecks className="w-4 h-4 text-emerald-600" />
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600">
                      {translate("Grave Placement Rules")}
                    </p>
                  </div>
                  <ul className="p-4 space-y-2">
                    {fullMosque.organisation.graverules.map((rule, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                      >
                        <span className="text-emerald-600 font-semibold shrink-0">
                          {i + 1}.
                        </span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {!(fullMosque?.jenazahmanagementpayment?.length > 0) &&
              !(
                fullMosque?.organisation?.canmanagegrave &&
                fullMosque?.organisation?.graverules?.length > 0
              ) && (
                <p className="text-sm text-slate-400 dark:text-slate-500 text-center py-4">
                  {translate("No additional payment or rules to display.")}
                </p>
              )}
          </>
        )}

        {mosque && (
          <div className="flex gap-2 pt-2 pb-6 lg:pb-0 lg:justify-end">
            {pageStep === 1 ? (
              <>
                {!isQrView && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate("/")}
                    className="flex-1 lg:flex-none lg:min-w-[140px]"
                  >
                    {translate("Cancel")}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold lg:flex-none lg:min-w-[140px]"
                >
                  {translate("Next")}
                </Button>
              </>
            ) : pageStep === 2 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPageStep(1)}
                  className="flex-1 lg:flex-none lg:min-w-[140px]"
                >
                  {translate("Back")}
                </Button>
                <Button
                  type="button"
                  onClick={handleNextFromStep2}
                  disabled={
                    !hasSearched ||
                    isSearching ||
                    isCaseApproved ||
                    isCaseBlocking ||
                    isDeceasedBlocking
                  }
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold lg:flex-none lg:min-w-[140px]"
                >
                  {translate("Next")}
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPageStep(2)}
                  className="flex-1 lg:flex-none lg:min-w-[140px]"
                >
                  {translate("Back")}
                </Button>
                <Button
                  type="submit"
                  disabled={
                    createCase.isPending ||
                    !hasSearched ||
                    isSearching ||
                    isCaseApproved ||
                    isCaseBlocking ||
                    isDeceasedBlocking
                  }
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold lg:flex-none lg:min-w-[140px]"
                >
                  {createCase.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  {translate("Submit")}
                </Button>
              </>
            )}
          </div>
        )}
      </form>

      <aside className="hidden xl:block space-y-4 sticky top-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm p-5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-4">
            {translate("Steps")}
          </p>
          <ol className="space-y-3">
            {[
              translate("Location & Procedure"),
              translate("Deceased Details"),
              translate("Review & Confirmation"),
            ].map((label, i) => {
              const step = i + 1;
              const active = !!mosque && step === pageStep;
              const done = !!mosque && step < pageStep;
              return (
                <li key={step} className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 shrink-0 rounded-full text-xs font-semibold flex items-center justify-center ${
                      done || active
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-400"
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-4 h-4" /> : step}
                  </span>
                  <span
                    className={`text-sm ${
                      active
                        ? "font-semibold text-slate-800 dark:text-slate-100"
                        : done
                          ? "text-slate-600 dark:text-slate-300"
                          : "text-slate-400 dark:text-slate-500"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
            {translate(
              "Please bring a softcopy of the Death Confirmation letter and Police Report along with any related supporting documents when you go to the mosque",
            )}
          </p>
        </div>
      </aside>
      </div>

      {isQrView && <AppDownloadFooter />}
    </div>
  );
}
