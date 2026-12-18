// @ts-nocheck
import { useState, useEffect, useMemo, useRef } from "react";
import { openPaymentUrl } from "@/utils/payment";
import { Heart, Building2, CreditCard, User, XCircle, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  showError,
  showSuccess,
  showWarning,
} from "@/components/ToastrNotification";
import BackNavigation from "@/components/BackNavigation";
import DonationFilter from "@/components/DonationFilter";
import {
  DONATION_AMOUNTS,
  normalizeState,
  paymentStatus,
  PLATFORM_DONATION_FEE,
  STATES_MY,
  VerificationStatus,
} from "@/utils/enums";
import { useGetTahfizCoordinates } from "@/mutations/useTahfizMutations";
import { useGetOrganisationCoordinates } from "@/mutations/useOrganisationMutations";
import { usePublicPaymentMethods } from "@/mutations/usePublicPaymentMethods";
import PaymentQrDisplay from '@/components/PaymentQrDisplay';
import { useForm } from "react-hook-form";
import { trpc } from "@/utils/trpc";
import { validateFields } from "@/utils/validations";
import { useLocationContext } from "@/providers/LocationProvider";
import { defaultDonationField } from "@/utils/defaultformfields";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import { useSearchParams } from "react-router-dom";
import { activityLogError, clearQueryParams } from "@/utils/helpers";
import { translate } from "@/utils/translations";
import PaymentSuccessfulComponent from "@/components/PaymentSuccessfulComponent";
import { getStoredGoogleUser, userGoogleAccess } from "@/utils/auth";
import PageTour, { TourHelpButton } from "@/components/onboarding/PageTour";
import { useAccountPhone, useSavePhonePrompt } from "@/components/SavePhonePrompt";
import { EmailInput, PhoneInput } from "@/components/forms/ContactInputs";
import { isValidEmail } from "@/utils/contactFormat";

function Section({
  title,
  icon: Icon,
  accent = "emerald",
  headerAction,
  tour, // data-tour target for the welcome-tour walkthrough
  children,
}) {
  const colors = {
    emerald: "text-emerald-600",
    violet: "text-violet-600",
    amber: "text-amber-500",
    blue: "text-blue-500",
    rose: "text-rose-500",
  };
  return (
    <div data-tour={tour} className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-2">
          {Icon && <Icon className={`w-4 h-4 ${colors[accent]}`} />}
          <p
            className={`text-[11px] font-semibold uppercase tracking-widest ${colors[accent]}`}
          >
            {title}
          </p>
        </div>
        {headerAction ? <div>{headerAction}</div> : null}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

export default function DonationPage() {
  const { googleUser } = userGoogleAccess();
  const hasAppliedUrlRecipient = useRef(false);
  const hasAutoSelectedNearest = useRef(false);
  const [searchParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedState, setSelectedState] = useState(() => {
    const rawState = searchParams.get("state");
    if (!rawState || rawState === "nearby") return "nearby";
    const matched = STATES_MY.find(
      (s) => normalizeState(s) === normalizeState(rawState),
    );
    return matched || "nearby";
  });

  const urlParamId = searchParams.get("id") || null;
  const urlParamType = searchParams.get("type");
  const status_id = searchParams.get("status_id");
  const order_id = searchParams.get("order_id");

  const [loadingPayment, setLoadingPayment] = useState(false);
  const [paymentSucceeded, setPaymentSucceeded] = useState(false);
  const [paidOrderNo, setPaidOrderNo] = useState(null);
  // phone pre-fill from the signed-in Google account (database); on submit, offer to
  // save a typed phone to the account (components/SavePhonePrompt.jsx)
  const { phone: accountPhone } = useAccountPhone();
  const { askToSave, prompt: savePhonePrompt } = useSavePhonePrompt((payload) =>
    proceedToPayment(payload),
  );
  const { watch, setValue, handleSubmit, reset } = useForm({
    defaultValues: {
      ...defaultDonationField,
      donorname: "HAMBA ALLAH",
    },
  });
  const { userLocation, userState, locationDenied } = useLocationContext();

  const recipientType = watch("recipientType");
  const selectedRecipient = watch("selectedRecipient");
  const amount = watch("amount");
  const customAmount = watch("customAmount");
  const paymentMethod = watch("paymentMethod");
  const donorname = watch("donorname");
  const donorphoneno = watch("donorphoneno");
  const donoremail = watch("donoremail");
  const notes = watch("notes");
  const hasDonorInfo = Boolean(
    donorname || donoremail || donorphoneno || notes,
  );

  const createBillMutation = trpc.billplz.createBill.useMutation();
  const saveTransactionAccountMutation =
    trpc.billplz.saveTransactionAccount.useMutation();
  const createLogMutation = trpc.activityLogs.create.useMutation();
  const createDonationRunningNoMutation =
    trpc.runningNo.createDonationRunningNo.useMutation();
  const createDonation = trpc.donation.create.useMutation({
    onSuccess: () => {
      showSuccess(translate("Thank you! Your donation has been recorded."));
      reset(defaultDonationField);
    },
  });

  useEffect(() => {
    if (googleUser) {
      setValue("donorname", googleUser?.name ?? "");
      setValue("donoremail", googleUser?.email ?? "");
    }
  }, [googleUser]);

  useEffect(() => {
    if (accountPhone && !watch("donorphoneno")) setValue("donorphoneno", accountPhone);
  }, [accountPhone]);

  useEffect(() => {
    if (locationDenied) showWarning(translate("Location not available"));
  }, [locationDenied]);

  const baseAmount = useMemo(
    () => Number(customAmount || amount) || 0,
    [amount, customAmount],
  );
  const payableAmount = useMemo(
    () =>
      baseAmount > 0 ? baseAmount + Number(PLATFORM_DONATION_FEE || 0) : 0,
    [baseAmount],
  );

  // Handles a terminal payment result, whether it came from the web
  // redirect (`?status_id=...` in the URL, see effect below) or from native
  // polling via `openPaymentUrl`'s `onStatus` callback (see handlePaymentConfig).
  const handlePaymentResult = (statusText, orderId) => {
    const pendingDonation = localStorage.getItem("donationPending");
    if (!pendingDonation) return;

    const { formData, baseAmount, payableAmount, selectedAccount } =
      JSON.parse(pendingDonation);

    const handleFinally = () => {
      clearQueryParams();
      localStorage.removeItem("donationPending");
      setLoadingPayment(false);
    };

    if (statusText === "Success") {
      setLoadingPayment(true);
      setPaymentSucceeded(true);
      setPaidOrderNo(orderId || null);
      showSuccess(translate("Payment successful!"));

      const storedUser =
        localStorage.getItem("googleAuth") ||
        sessionStorage.getItem("googleAuth");
      let googleRecordPayload = null;

      if (storedUser) {
        googleRecordPayload = JSON.parse(storedUser);
      }

      createDonation
        .mutateAsync({
          ...formData,
          amount: Number(baseAmount ?? payableAmount ?? 0) || null,
          tahfizcenter:
            formData.recipientType === "tahfiz" && formData.selectedRecipient
              ? { id: Number(formData.selectedRecipient) }
              : null,
          organisation:
            formData.recipientType === "organisation" &&
            formData.selectedRecipient
              ? { id: Number(formData.selectedRecipient) }
              : null,
          status: VerificationStatus.PENDING,
          referenceno: orderId || null,
          googleuserId: googleRecordPayload?.id ?? null,
        })
        .then(async (res) => {
          if (res) {
            const orderNo = String(orderId || "");

            if (
              orderNo &&
              selectedAccount?.accountno &&
              selectedAccount?.bankname
            ) {
              try {
                await saveTransactionAccountMutation.mutateAsync({
                  orderNo,
                  accountNo: selectedAccount?.accountno ?? "",
                  bankName: selectedAccount?.bankname ?? "",
                  type: "Donation",
                });
              } catch (accountError) {
                await createLogMutation.mutateAsync({
                  activitytype: "Save Transaction Account",
                  functionname: "saveTransactionAccountMutation.mutateAsync",
                  useremail: "",
                  level: "error",
                  summary: activityLogError(accountError),
                  extramessage: JSON.stringify({ orderNo, selectedAccount }),
                });
              }
            }
          }
        })
        .catch((error) => {
          return createLogMutation.mutateAsync({
            activitytype: "Create Donation",
            functionname: "createDonation.mutateAsync",
            useremail: "",
            level: "error",
            summary: activityLogError(error),
            extramessage: pendingDonation,
          });
        })
        .finally(handleFinally);
    } else if (statusText === "Pending") {
      showError(translate("Payment is still being processed."));
      setLoadingPayment(false);
    } else {
      showError(translate("Payment failed."));
      setLoadingPayment(false);
    }
  };

  useEffect(() => {
    if (!status_id) return;
    handlePaymentResult(paymentStatus[status_id] || "Unknown", order_id);
  }, [searchParams]);

  const hasSpecificState = selectedState !== "nearby" && !!selectedState;

  const shouldFetchOrganisation =
    recipientType === "organisation" && (!!userLocation || hasSpecificState);

  const shouldFetchTahfiz =
    recipientType === "tahfiz" && (!!userLocation || hasSpecificState);

  const { organisations = [], isLoading: isOrgLoading } =
    useGetOrganisationCoordinates(
      shouldFetchOrganisation && userLocation
        ? { latitude: userLocation.lat, longitude: userLocation.lng }
        : null,
      selectedState === "nearby" ? userState : selectedState,
      undefined,
      true,
      true,
    );

  const { data: tahfizCenters = [], isLoading: isTahfizLoading } =
    useGetTahfizCoordinates({
      coordinates:
        shouldFetchTahfiz && userLocation
          ? { latitude: userLocation.lat, longitude: userLocation.lng }
          : null,
      filterState: selectedState === "nearby" ? userState : selectedState,
      isTahlilServiceOnly: false,
      filterHasPaymentConfig: true,
    });

  const isPreselected = !!urlParamId && !!urlParamType;
  const isListLoading = isOrgLoading || isTahfizLoading;
  const recipientList =
    recipientType === "organisation" ? organisations : tahfizCenters;

  const selectedRecipientObj = recipientList.find(
    (r) => String(r.id) === String(selectedRecipient),
  );

  useEffect(() => {
    if (!urlParamType || !["tahfiz", "organisation"].includes(urlParamType))
      return;
    setValue("recipientType", urlParamType);
    setValue("paymentMethod", "");
  }, [urlParamType, setValue]);

  // Auto-pick the nearest recipient (list is already sorted nearest-first by
  // the backend) once, on first load — after that the user is in control via
  // the DonationFilter sheet.
  useEffect(() => {
    if (isPreselected || hasAutoSelectedNearest.current) return;
    if (isListLoading || recipientList.length === 0) return;
    setValue("selectedRecipient", String(recipientList[0].id));
    hasAutoSelectedNearest.current = true;
  }, [isPreselected, isListLoading, recipientList, setValue]);

  useEffect(() => {
    if (hasAppliedUrlRecipient.current || !urlParamId || !urlParamType) return;

    if (urlParamType === "tahfiz" && tahfizCenters.length > 0) {
      setValue("selectedRecipient", String(urlParamId));
      hasAppliedUrlRecipient.current = true;
    }

    if (urlParamType === "organisation" && organisations.length > 0) {
      setValue("selectedRecipient", String(urlParamId));
      hasAppliedUrlRecipient.current = true;
    }
  }, [
    urlParamId,
    urlParamType,
    tahfizCenters.length,
    organisations.length,
    setValue,
  ]);

  const { data: paymentPlatforms = [], isFetching: loadingMethods, isError: methodsError } =
    usePublicPaymentMethods(recipientType, selectedRecipient);

  useEffect(() => {
    if (!selectedRecipient) return;

    const exists =
      recipientType === "organisation"
        ? organisations.some((o) => String(o.id) === String(selectedRecipient))
        : tahfizCenters.some((t) => String(t.id) === String(selectedRecipient));

    if (!exists) {
      setValue("selectedRecipient", "");
      setValue("paymentMethod", "");
    }
  }, [
    organisations,
    tahfizCenters,
    selectedRecipient,
    recipientType,
    setValue,
  ]);

  const displayPaymentPlatforms = useMemo(() => {
    if (!selectedRecipientObj || loadingMethods || methodsError) return paymentPlatforms;
    return paymentPlatforms.some(p => p.kind === 'qr') ? paymentPlatforms : [
      ...paymentPlatforms,
      { code: '__qr_unavailable', name: 'QR Payment', kind: 'qr', fields: [], qrUrl: null, unavailable: true },
    ];
  }, [paymentPlatforms, selectedRecipientObj, loadingMethods, methodsError]);

  const selectedPlatform = displayPaymentPlatforms.find(
    (p) => p.code === paymentMethod,
  );
  const selectedAccount = useMemo(() => {
    if (!selectedPlatform?.fields?.length)
      return { bankname: "", accountno: "" };
    const fields = selectedPlatform.fields;
    return {
      bankname: fields.find((f) => f.key === "bank_name")?.value?.trim() || "",
      accountno:
        fields.find((f) => f.key === "account_no")?.value?.trim() || "",
    };
  }, [selectedPlatform]);

  const paymentRecipientRef = useRef('');
  useEffect(() => {
    const recipientKey = `${recipientType}:${selectedRecipient}`;
    if (displayPaymentPlatforms.length && paymentRecipientRef.current !== recipientKey) {
      paymentRecipientRef.current = recipientKey;
      setValue('paymentMethod', displayPaymentPlatforms.find(p => p.kind === 'bank')?.code || displayPaymentPlatforms[0].code);
      return;
    }
    if (!displayPaymentPlatforms.length) {
      if (paymentMethod) setValue('paymentMethod', '');
      return;
    }
    if (!displayPaymentPlatforms.some((p) => p.code === paymentMethod))
      setValue("paymentMethod", displayPaymentPlatforms[0].code);
  }, [displayPaymentPlatforms, paymentMethod, setValue, recipientType, selectedRecipient]);

  const handlePaymentConfig = async (formData) => {
    if (!formData) return false;
    if (selectedPlatform?.kind === 'qr') return false;
    if (!paymentPlatforms.some(p => p.code === formData.paymentMethod)) return false;
    setLoadingPayment(true);
    localStorage.setItem(
      "donationPending",
      JSON.stringify({ formData, baseAmount, payableAmount, selectedAccount }),
    );
    const nextRunningNo = await createDonationRunningNoMutation.mutateAsync();
    const year = new Date().getFullYear();
    const runningNo = `DON-${year}-${String(nextRunningNo).padStart(4, "0")}`;
    try {
      const bill = await createBillMutation.mutateAsync({
        amount: payableAmount,
        referenceNo: runningNo,
        name: formData?.donorname ?? "ANONYMOUS",
        // backend fills a placeholder email only when none is given; never a fake phone
        email: formData?.donoremail?.trim() || null,
        phone: formData?.donorphoneno?.trim() || null,
        returnTo: "donation",
        googleUserId: getStoredGoogleUser()?.id ?? null,
      });
      if (bill?.paymentUrl) {
        openPaymentUrl(bill.paymentUrl, {
          orderNo: runningNo,
          onStatus: (statusText) => {
            if (statusText) handlePaymentResult(statusText, runningNo);
            else setLoadingPayment(false);
          },
        });
        setLoadingPayment(false);
        return true;
      } else {
        setLoadingPayment(false);
        showError("No payment URL returned.");
      }
    } catch (err) {
      setLoadingPayment(false);
      showError(err.message || "Unknown error");
    }
  };

  const onSubmit = async (formData) => {
    if (selectedPlatform?.kind === 'qr') return;
    const isValid = validateFields(formData, [
      { field: "recipientType", label: "Recipient Type", type: "select" },
      { field: "selectedRecipient", label: "Recipient", type: "text" },
      { field: "email", label: "Email", type: "email", required: false },
      { field: "paymentMethod", label: "Payment Method", type: "text" },
    ]);
    if (!isValid) return;
    if (!baseAmount) {
      showError(translate("Please complete donation information"));
      return;
    }
    const phone = (formData.donorphoneno || "").trim();
    // Online payment (Billplz) needs a way to reach the payer: email or phone, at least one.
    if (!phone && !(formData.donoremail || "").trim()) {
      showError(translate("Please enter your email or phone number."));
      return;
    }
    if (!isValidEmail(formData.donoremail)) {
      showError(translate("Please enter a valid email."));
      return;
    }
    if (askToSave(phone, formData)) return;

    await proceedToPayment(formData);
  };

  const proceedToPayment = async (payload) => {
    const resPayment = await handlePaymentConfig(payload);
    if (!resPayment) {
      showError("Payment Failed");
      setLoadingPayment(false);
    }
  };

  if (loadingPayment) return <PageLoadingComponent />;
  if (status_id || paymentSucceeded)
    return (
      <PaymentSuccessfulComponent
        receiptOrderNo={
          paidOrderNo || (paymentStatus[status_id] === "Success" ? order_id : null)
        }
      />
    );

  const clearDonorInfo = () => {
    setValue("donorname", "");
    setValue("donoremail", "");
    setValue("donorphoneno", "");
    setValue("notes", "");
  };

  return (
    <div className="min-h-screen pb-10">
      <BackNavigation title={translate("Donation")} rightAction={<TourHelpButton id="DonationPage" />} />
      <PageTour id="DonationPage" />

      <div className="max-w-2xl mx-auto px-2 space-y-4 lg:max-w-5xl lg:px-0">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1fr)_17.5rem] xl:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_auto_auto_auto_1fr] lg:gap-x-6 lg:gap-y-4 lg:items-start">
          <Section
            tour="donation-recipient"
            title={translate("Donation Recipient")}
            icon={Heart}
            accent="rose"
          >
            {isPreselected ? (
              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-rose-100 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20">
                <div className="w-9 h-9 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
                  {urlParamType === "organisation" ? (
                    <Building2 className="w-4 h-4 text-rose-500" />
                  ) : (
                    <Building2 className="w-4 h-4 text-rose-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-400 leading-none mb-0.5">
                    {urlParamType === "organisation"
                      ? translate("Organisation")
                      : translate("Tahfiz Center")}
                  </p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {selectedRecipientObj?.name ?? translate("Loading...")}
                  </p>
                </div>
              </div>
            ) : selectedRecipientObj ? (
              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-rose-100 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/20">
                <div className="w-9 h-9 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4 text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-rose-400 leading-none mb-0.5">
                    {recipientType === "organisation"
                      ? translate("Organisation")
                      : translate("Tahfiz Center")}
                  </p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {selectedRecipientObj.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-700 dark:hover:text-rose-400 shrink-0"
                >
                  {translate("Change")}
                </button>
              </div>
            ) : (
              <div className="text-center py-6 space-y-2">
                <p className="text-xs text-slate-400">
                  {isListLoading
                    ? translate("Searching...")
                    : translate("No recipient found nearby")}
                </p>
                <button
                  type="button"
                  onClick={() => setFilterOpen(true)}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-700 dark:hover:text-rose-400"
                >
                  {translate("Choose Recipient")}
                </button>
              </div>
            )}
          </Section>

          {(loadingMethods || methodsError) && <p role="status" className="text-sm text-slate-500">{translate(methodsError ? 'Payment details unavailable' : 'Loading...')}</p>}
          {displayPaymentPlatforms.length > 0 && (
            <Section
              tour="donation-method"
              title={translate("Payment Method")}
              icon={CreditCard}
              accent="emerald"
            >
              <div className="space-y-2">
                {displayPaymentPlatforms.map((p) => {
                  const isSelected = paymentMethod === p.code;
                  return (
                    <label
                      key={p.code}
                      onClick={() => setValue("paymentMethod", p.code)}
                      className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? "border-emerald-400 bg-emerald-50 dark:border-emerald-600 dark:bg-emerald-900/20"
                          : "border-slate-100 bg-slate-50 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:bg-slate-700"
                      }`}
                    >
                      <input type="radio" name="displayPaymentMethod" value={p.code} checked={isSelected} onChange={() => setValue('paymentMethod', p.code)} className="sr-only peer" />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-600 peer-focus-visible:ring-offset-2 ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-500"
                            : "border-slate-300 dark:border-slate-600"
                        }`}
                      >
                        {isSelected && (
                          <div className="w-2 h-2 bg-white rounded-full" />
                        )}
                      </div>
                      <CreditCard className="w-4 h-4 text-slate-400" />
                      <span
                        className={`text-sm font-medium ${isSelected ? "text-emerald-800 dark:text-emerald-300" : "text-slate-700 dark:text-slate-300"}`}
                      >
                        {translate(p.kind === 'qr' ? 'QR Payment' : p.name)}
                      </span>
                    </label>
                  );
                })}

                {selectedPlatform?.kind === 'qr' ? (
                  <>
                    <PaymentQrDisplay key={`${recipientType}-${selectedRecipient}-${selectedPlatform.qrUrl}`} name={selectedRecipientObj?.name} src={selectedPlatform.qrUrl} location={selectedRecipientObj?.state} recipientLabel={translate(recipientType === 'tahfiz' ? 'Tahfiz Center' : 'Organisation')} />
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {translate("No receipt is issued for QR payments. Keep the transaction slip from your banking app as proof of payment.")}
                    </p>
                  </>
                ) : selectedPlatform && (
                  <div className="mt-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl border border-slate-100 dark:border-slate-600 space-y-2">
                    {selectedPlatform.fields.map((f) =>
                      f.fieldtype === "image" ? (
                        <img
                          key={f.key}
                          src={f.value}
                          alt={f.label}
                          className="max-w-[180px] rounded-lg border"
                        />
                      ) : (
                        <p
                          key={f.key}
                          className="text-xs text-slate-600 dark:text-slate-400"
                        >
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {f.label}:
                          </span>{" "}
                          {f.value}
                        </p>
                      ),
                    )}
                  </div>
                )}
              </div>
            </Section>
          )}

          {selectedPlatform?.kind !== 'qr' && <>
          <Section tour="donation-amount" title={translate("Total Donations")} accent="amber">
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-1.5">
                {DONATION_AMOUNTS.map((amt) => {
                  const isActive = amount === String(amt);
                  return (
                    <Button
                      key={amt}
                      type="button"
                      onClick={() => {
                        if (isActive) {
                          setValue("amount", "");
                        } else {
                          setValue("amount", String(amt));
                          setValue("customAmount", "");
                        }
                      }}
                      className={`py-2.5 rounded-xl text-sm font-semibold border transition-all active:scale-95 ${
                        isActive
                          ? "bg-amber-500 border-amber-500 text-white shadow-sm lg:hover:bg-amber-600"
                          : "bg-slate-50 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-amber-300 hover:bg-amber-50 dark:hover:border-amber-500/60 dark:hover:text-amber-200"
                      }`}
                    >
                      RM {amt}
                    </Button>
                  );
                })}
              </div>

              <Input
                type="number"
                placeholder={`${translate("Other amount")} (RM)`}
                value={customAmount}
                onChange={(e) => {
                  setValue("customAmount", e.target.value);
                  setValue("amount", "");
                }}
                className="h-10 rounded-xl border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 dark:text-slate-200 text-sm"
              />

              {baseAmount > 0 && (
                <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 lg:hidden">
                  <div className="flex justify-between items-center px-3 py-2 bg-slate-50 dark:bg-slate-700 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      {translate("Donation Amount")}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      RM {baseAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-3 py-2 border-t border-slate-100 dark:border-slate-700 text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      {translate("Platform Fee")}
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      RM {Number(PLATFORM_DONATION_FEE).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center px-3 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border-t border-slate-100 dark:border-slate-700">
                    <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                      {translate("Total Amount")}
                    </span>
                    <span className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                      RM {payableAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Section>

          <Section
            title={translate("Donor Information")}
            icon={User}
            accent="blue"
            headerAction={
              <button
                type="button"
                onClick={clearDonorInfo}
                disabled={!hasDonorInfo}
                title={translate("Clear")}
                aria-label={translate("Clear donor information")}
                className="inline-flex items-center justify-center text-slate-400 hover:text-red-500 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
              >
                <XCircle className="w-4 h-4" />
              </button>
            }
          >
            <div className="space-y-3 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-3">
              <Input
                placeholder={translate("Name")}
                value={donorname}
                onChange={(e) => setValue("donorname", e.target.value)}
                className="h-10 rounded-xl border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 text-sm xl:col-span-2"
              />
              <EmailInput
                placeholder={translate("Email")}
                value={donoremail}
                onChange={(v) => setValue("donoremail", v)}
                className="h-10 rounded-xl border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 text-sm"
              />
              <PhoneInput
                placeholder={translate("Phone No")}
                value={donorphoneno}
                onChange={(v) => setValue("donorphoneno", v)}
                className="h-10 rounded-xl border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 text-sm"
              />
              <Textarea
                placeholder={translate("Notes")}
                value={notes}
                onChange={(e) => setValue("notes", e.target.value)}
                className="rounded-xl border-slate-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 text-sm resize-none xl:col-span-2"
                rows={3}
              />
              <div className="xl:col-span-2 flex gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                <span className="text-base leading-none mt-0.5">📩</span>
                <span>
                  {translate(
                    "Email or phone number is required for online payment. The receipt is sent to your email if you give one.",
                  )}
                </span>
              </div>
            </div>
          </Section>

          <button
            data-tour="donation-submit"
            type="submit"
            disabled={!selectedPlatform || selectedPlatform.unavailable || paymentPlatforms.length === 0 || createDonation.isPending}
            className={`w-full h-12 rounded-2xl font-semibold text-sm shadow-lg transition-all lg:hidden
            ${
              paymentPlatforms.length > 0 && selectedPlatform && !selectedPlatform.unavailable
                ? "bg-gradient-to-r from-emerald-600 to-emerald-500 text-white active:opacity-80"
                : "bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
            }
          `}
          >
            {createDonation.isPending
              ? translate("Submitting...")
              : translate("Submit Donation")}
          </button>
          </>}

          {/* Desktop (lg+) only: sticky order summary + pay button beside the form. */}
          <aside className="hidden lg:block lg:col-start-2 lg:row-start-1 lg:row-span-5 lg:sticky lg:top-8">
            <Section title={translate("Summary")} icon={Receipt} accent="emerald">
              <div className="space-y-4">
                <dl className="space-y-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400 shrink-0">{translate("Recipient")}</dt>
                    <dd className="font-semibold text-slate-800 dark:text-slate-100 text-right min-w-0 break-words">
                      {selectedRecipientObj?.name ?? "—"}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500 dark:text-slate-400 shrink-0">{translate("Payment Method")}</dt>
                    <dd className="font-semibold text-slate-800 dark:text-slate-100 text-right min-w-0 break-words">
                      {selectedPlatform ? translate(selectedPlatform.kind === 'qr' ? 'QR Payment' : selectedPlatform.name) : "—"}
                    </dd>
                  </div>
                </dl>

                {selectedPlatform?.kind !== 'qr' && (
                  <>
                    <div className="rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 text-sm">
                      <div className="flex justify-between items-center px-3 py-2 bg-slate-50 dark:bg-slate-700/60">
                        <span className="text-slate-500 dark:text-slate-400">{translate("Donation Amount")}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">RM {baseAmount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-2 border-t border-slate-100 dark:border-slate-700">
                        <span className="text-slate-500 dark:text-slate-400">{translate("Platform Fee")}</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {baseAmount > 0 ? `RM ${Number(PLATFORM_DONATION_FEE).toFixed(2)}` : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-3 bg-emerald-50 dark:bg-emerald-900/20 border-t border-slate-100 dark:border-slate-700">
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">{translate("Total Amount")}</span>
                        <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">RM {payableAmount.toFixed(2)}</span>
                      </div>
                    </div>

                    <button
                      data-tour="donation-submit"
                      type="submit"
                      disabled={!selectedPlatform || selectedPlatform.unavailable || paymentPlatforms.length === 0 || createDonation.isPending}
                      className={`w-full h-12 rounded-xl font-semibold text-sm shadow-md transition-all ${
                        paymentPlatforms.length > 0 && selectedPlatform && !selectedPlatform.unavailable
                          ? "bg-gradient-to-r from-emerald-600 to-emerald-500 text-white hover:brightness-110 active:opacity-80"
                          : "bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-slate-400 cursor-not-allowed shadow-none"
                      }`}
                    >
                      {createDonation.isPending
                        ? translate("Submitting...")
                        : translate("Submit Donation")}
                    </button>
                  </>
                )}
              </div>
            </Section>
          </aside>
        </form>
      </div>

      {savePhonePrompt}

      <DonationFilter
        open={filterOpen}
        onOpenChange={setFilterOpen}
        recipientType={recipientType}
        onRecipientTypeChange={(v) => {
          setValue("recipientType", v);
          setValue("selectedRecipient", "");
          setValue("paymentMethod", "");
        }}
        recipients={recipientList}
        isLoading={isListLoading}
        selectedState={selectedState}
        onStateChange={(v) => {
          setSelectedState(v);
          setValue("selectedRecipient", "");
          setValue("paymentMethod", "");
        }}
        selectedRecipientId={selectedRecipient}
        onSelectRecipient={(id) => {
          setValue("selectedRecipient", String(id));
          setValue("paymentMethod", "");
        }}
      />
    </div>
  );
}
