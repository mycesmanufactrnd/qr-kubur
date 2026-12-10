// @ts-nocheck
import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { openPaymentUrl } from "@/utils/payment";
import FileUploadForm from "@/components/forms/FileUploadForm.jsx";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  ArrowLeft,
  Building2,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import MapBox from "@/components/MapBox";
import DirectionButton from "@/components/DirectionButton";
import DonationButton from "@/components/DonationButton";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import PaymentSuccessfulComponent from "@/components/PaymentSuccessfulComponent";
import { useLocationContext } from "@/providers/LocationProvider";
import { useGetConfigByEntity } from "@/mutations/usePaymentConfigMutations";
import { PLATFORM_FEE, paymentStatus } from "@/utils/enums";
import { activityLogError, shareLink } from "@/utils/helpers";
import { trpc } from "@/utils/trpc";
import { validateFields } from "@/utils/validations";
import { showError, showSuccess } from "@/components/ToastrNotification";
import TextInputForm from "@/components/forms/TextInputForm.jsx";
import { getStoredGoogleUser, userGoogleAccess } from "@/utils/auth";
import { appendCurrentUserToFormData, resolveFileUrl, apiUrl } from "@/utils";
import { translate } from "@/utils/translations";
import { useAccountPhone, useSavePhonePrompt } from "@/components/SavePhonePrompt";
import PageTour, { TourHelpButton } from "@/components/onboarding/PageTour";

export default function OrganisationDetails() {
  const { googleUser } = userGoogleAccess();
  const navigate = useNavigate();
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [paymentSucceeded, setPaymentSucceeded] = useState(false);
  const [paidOrderNo, setPaidOrderNo] = useState(null);
  const { userLocation } = useLocationContext();
  const [searchParams] = useSearchParams();
  const organisationId = searchParams.get("id")
    ? Number(searchParams.get("id"))
    : null;
  const deadpersonId = searchParams.get("deadpersonId")
    ? Number(searchParams.get("deadpersonId"))
    : null;
  const graveId = searchParams.get("graveId")
    ? Number(searchParams.get("graveId"))
    : null;
  const [selectedServices, setSelectedServices] = useState([]);
  const [isQuotationDialogOpen, setIsQuotationDialogOpen] = useState(false);
  // phone pre-fill from the signed-in Google account (database); on submit, offer to
  // save a typed phone to the account (components/SavePhonePrompt.jsx)
  const { phone: accountPhone } = useAccountPhone();
  const { askToSave, prompt: savePhonePrompt } = useSavePhonePrompt((payload) =>
    proceedToPayment(payload),
  );
  const [uploading, setUploading] = useState(false);

  const {
    control,
    watch,
    setValue,
    handleSubmit,
    register,
    formState: { errors },
  } = useForm({
    defaultValues: {
      payername: "",
      payeremail: "",
      payerphone: "",
      paymentMethod: "",
      servicephotourl: "",
      servicedescription: "",
    },
  });
  const paymentMethod = watch("paymentMethod");

  const createBillMutation = trpc.billplz.createBill.useMutation();
  const saveTransactionAccountMutation =
    trpc.billplz.saveTransactionAccount.useMutation();
  const createLogMutation = trpc.activityLogs.create.useMutation();
  const createQuoteRunningNoMutation =
    trpc.runningNo.createQuotationRunningNo.useMutation();
  const createOrganisationQuotation = trpc.quotation.create.useMutation();

  const handleFileUpload = async (file, bucketName) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      appendCurrentUserToFormData(fd);
      const res = await fetch(apiUrl(`/api/upload/${bucketName}`), {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        showError(translate("Failed to upload photo"));
        return null;
      }
      const data = await res.json();
      showSuccess(translate("Photo uploaded"));
      return data.file_url;
    } catch {
      showError("Failed to upload photo");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const status_id = searchParams.get("status_id");
  const order_id = searchParams.get("order_id");

  useEffect(() => {
    if (googleUser) {
      setValue("payername", googleUser?.name ?? "");
      setValue("payeremail", googleUser?.email ?? "");
    }
  }, [googleUser]);

  useEffect(() => {
    if (accountPhone && !watch("payerphone")) setValue("payerphone", accountPhone);
  }, [accountPhone]);

  const {
    data: organisation,
    isLoading,
    isError,
  } = trpc.organisation.getById.useQuery(
    { id: organisationId ?? 0 },
    { enabled: !!organisationId },
  );
  const { data: deadPerson } = trpc.deadperson.getDeadPersonById.useQuery(
    { id: deadpersonId ?? null },
    { enabled: !!deadpersonId },
  );
  const { data: graveRecord } = trpc.grave.getGraveById.useQuery(
    { id: graveId ?? 0 },
    { enabled: !!graveId },
  );
  const { data: paymentConfigs = [] } = useGetConfigByEntity({
    entityId: organisationId ?? undefined,
    entityType: "organisation",
    enabled: !!organisationId,
  });

  const paymentPlatforms = useMemo(() => {
    const map = {};
    paymentConfigs.forEach((config) => {
      if (!config.paymentplatform) return;
      const code = config.paymentplatform.code;
      if (!map[code])
        map[code] = { code, name: config.paymentplatform.name, fields: [] };
      if (config.paymentfield) {
        map[code].fields.push({
          key: config.paymentfield.key,
          label: config.paymentfield.label,
          fieldtype: config.paymentfield.fieldtype,
          value: config.value,
        });
      }
    });
    return Object.values(map);
  }, [paymentConfigs]);

  const selectedPlatform = paymentPlatforms.find(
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

  const isFromDeadPerson = !!deadpersonId;
  const isFromGrave = !!graveId;
  const serviceItems = useMemo(() => {
    if (!organisation) return [];
    return (organisation.serviceoffered || []).map((name) => ({
      name,
      price: Number(organisation.serviceprice?.[name] || 0),
    }));
  }, [organisation]);

  const selectedServiceItems = useMemo(
    () => serviceItems.filter((s) => selectedServices.includes(s.name)),
    [serviceItems, selectedServices],
  );

  const quotationSubtotal = useMemo(
    () =>
      selectedServiceItems.reduce(
        (sum, item) => sum + Number(item.price || 0),
        0,
      ),
    [selectedServiceItems],
  );

  const quotationTotal = quotationSubtotal + PLATFORM_FEE;

  const toggleSelectedService = (name) => {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((v) => v !== name) : [...prev, name],
    );
  };

  useEffect(() => {
    if (!paymentPlatforms.length) return;
    const exists = paymentPlatforms.some((p) => p.code === paymentMethod);
    if (!exists) setValue("paymentMethod", paymentPlatforms[0].code);
  }, [paymentPlatforms, paymentMethod, setValue]);

  // Handles a terminal payment result, whether it came from the web
  // redirect (`?status_id=...` in the URL, see effect below) or from native
  // polling via `openPaymentUrl`'s `onStatus` callback (see handlePaymentConfig).
  const handlePaymentResult = (statusText, orderId) => {
    const pendingQuotationRaw = localStorage.getItem("quotationPending");
    if (!pendingQuotationRaw) return;
    const formData = JSON.parse(pendingQuotationRaw);
    const baseUrl = window.location.origin + window.location.pathname;
    const url = new URL(baseUrl);
    if (formData?.organisation?.id)
      url.searchParams.set("id", formData.organisation.id);
    if (formData?.deadperson?.id)
      url.searchParams.set("deadpersonId", formData.deadperson.id);
    if (formData?.grave?.id) url.searchParams.set("graveId", formData.grave.id);
    const handleFinally = () => {
      window.history.replaceState({}, document.title, url.toString());
      localStorage.removeItem("quotationPending");
      setSelectedServices([]);
      setIsQuotationDialogOpen(false);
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
      const googleRecordPayload = storedUser ? JSON.parse(storedUser) : null;
      createOrganisationQuotation
        .mutateAsync({
          ...formData,
          referenceno: orderId || formData.referenceno || null,
          googleuserId: googleRecordPayload?.id ?? null,
        })
        .then(async (res) => {
          if (res) {
            const orderNo = String(orderId || "");
            if (
              orderNo &&
              formData?.selectedAccount?.accountno &&
              formData?.selectedAccount?.bankname
            ) {
              try {
                await saveTransactionAccountMutation.mutateAsync({
                  orderNo,
                  accountNo: String(formData.selectedAccount.accountno),
                  bankName: String(formData.selectedAccount.bankname),
                  type: "Organisation",
                });
              } catch (err) {
                await createLogMutation.mutateAsync({
                  activitytype: "Save Transaction Account",
                  functionname: "saveTransactionAccountMutation.mutateAsync",
                  useremail: "",
                  level: "error",
                  summary: activityLogError(err),
                  extramessage: JSON.stringify({
                    orderNo,
                    selectedAccount: formData?.selectedAccount,
                  }),
                });
              }
            }
            setSelectedServices([]);
            setIsQuotationDialogOpen(false);
          }
        })
        .catch((err) =>
          createLogMutation.mutateAsync({
            activitytype: "Create Organisation Quotation",
            functionname: "createOrganisationQuotation.mutateAsync",
            useremail: "",
            level: "error",
            summary: activityLogError(err),
            extramessage: pendingQuotationRaw,
          }),
        )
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

  const onSubmit = async (formData) => {
    if (isFromGrave && !formData.servicephotourl) {
      showError(translate("Service Photo Required"));
      return;
    }
    const isValid = validateFields(
      { ...formData, selectedServiceItems, paymentPlatforms, paymentMethod },
      [
        { field: "selectedServiceItems", label: "Service Type", type: "array" },
        { field: "paymentPlatforms", label: "Payment Platform", type: "array" },
        { field: "paymentMethod", label: "Payment Method", type: "text" },
      ],
    );
    if (!isValid) return;
    const payername = (formData.payername || "").trim() || "ANONYMOUS";
    const payeremail =
      (formData.payeremail || "").trim() || "noreply@gmail.com";
    const payerphone = (formData.payerphone || "").trim() || "0123456789";
    const quotationDetails = {
      organisation: { id: Number(organisationId) },
      deadperson: deadpersonId ? { id: Number(deadpersonId) } : null,
      grave: graveId ? { id: Number(graveId) } : null,
      selectedservices: selectedServiceItems.map((item) => ({
        service: item.name,
        price: Number(item.price || 0),
      })),
      serviceamount: Number(quotationSubtotal.toFixed(2)),
      maintenancefeeamount: Number(PLATFORM_FEE.toFixed(2)),
      totalamount: Number(quotationTotal.toFixed(2)),
      payername,
      payeremail,
      payerphone,
      servicephotourl: isFromGrave ? formData.servicephotourl || null : null,
      servicedescription: isFromGrave
        ? formData.servicedescription || null
        : null,
    };
    const phone = (formData.payerphone || "").trim();
    if (askToSave(phone, quotationDetails)) return;

    await proceedToPayment(quotationDetails);
  };

  const proceedToPayment = async (payload) => {
    const resPayment = await handlePaymentConfig(payload);
    if (!resPayment) {
      showError(translate("Payment Failed"));
      setLoadingPayment(false);
    }
  };

  const handlePaymentConfig = async (quotationDetails) => {
    if (!quotationDetails) return false;
    setLoadingPayment(true);
    const nextRunningNo = await createQuoteRunningNoMutation.mutateAsync();
    const runningNo = `QUO-${new Date().getFullYear()}-${String(nextRunningNo).padStart(4, "0")}`;
    localStorage.setItem(
      "quotationPending",
      JSON.stringify({
        ...quotationDetails,
        referenceno: runningNo,
        selectedAccount,
      }),
    );
    try {
      const quotation = await createBillMutation.mutateAsync({
        amount: quotationDetails?.totalamount ?? 0,
        referenceNo: runningNo,
        name: quotationDetails?.payername ?? "ANONYMOUS",
        email: quotationDetails?.payeremail ?? "noreply@gmail.com",
        phone: quotationDetails?.payerphone ?? "0123456789",
        returnTo: "organisation",
        googleUserId: getStoredGoogleUser()?.id ?? null,
      });
      if (quotation?.paymentUrl) {
        openPaymentUrl(quotation.paymentUrl, {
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
        showError(translate("No payment URL returned."));
      }
    } catch (err) {
      setLoadingPayment(false);
      showError(err.message || "Unknown error");
    }
  };

  if (isLoading || loadingPayment) return <PageLoadingComponent />;
  if (status_id || paymentSucceeded)
    return (
      <PaymentSuccessfulComponent
        receiptOrderNo={
          paidOrderNo || (paymentStatus[status_id] === "Success" ? order_id : null)
        }
      />
    );
  if (isError || !organisation)
    return (
      <NoDataCardComponent isPage={true} description={translate("Organisation Not Found")} />
    );

  const imageSrc = resolveFileUrl(organisation.photourl, "bucket-organisation");

  return (
    <div className="min-h-screen">
      <PageTour id="OrganisationDetails" />
      <div className="relative h-64 md:h-80 overflow-hidden lg:max-w-6xl lg:mx-auto lg:rounded-3xl lg:shadow-sm">
        {imageSrc ? (
          <img
            src={imageSrc}
            referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
            alt={organisation.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-violet-500 via-purple-500 to-indigo-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 w-9 h-9 flex items-center justify-center bg-black/30 backdrop-blur-md border border-white/20 rounded-full text-white active:opacity-70 transition-opacity lg:top-5 lg:left-5 lg:w-10 lg:h-10 lg:hover:bg-black/50"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="absolute top-4 right-4 flex items-center gap-2 lg:top-5 lg:right-5">
          <TourHelpButton id="OrganisationDetails" />
          <button
            onClick={() =>
              shareLink({
                title: organisation?.name,
                text: `Visit ${organisation?.name}`,
                url: window.location.href,
              })
            }
            className="w-9 h-9 flex items-center justify-center bg-black/30 backdrop-blur-md border border-white/20 rounded-full text-white active:opacity-70 transition-opacity lg:w-10 lg:h-10 lg:hover:bg-black/50"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 px-5 pb-5 md:px-8 md:pb-8 lg:px-10 lg:pb-9">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap gap-2 mb-2">
              {organisation.organisationtype?.name && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm text-white border border-white/20">
                  {organisation.organisationtype.name}
                </span>
              )}
              {Array.isArray(organisation.states) && organisation.states[0] && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-sm text-white border border-white/20">
                  <MapPin className="w-3 h-3" />
                  {organisation.states[0]}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight lg:text-4xl">
              {organisation.name}
            </h1>
            {organisation.address && (
              <p className="text-white/70 text-xs mt-1 flex items-center gap-1 lg:text-sm lg:mt-2">
                <MapPin className="w-3 h-3" />
                {organisation.address}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-2 pt-4 pb-12 lg:px-0 lg:pt-6 lg:pb-0">
        <div data-tour="org-actions" className="flex flex-wrap gap-2 mb-4 w-fit lg:mb-6">
          <DirectionButton
            latitude={organisation.latitude}
            longitude={organisation.longitude}
          />
          {organisation.canbedonated && (
            <DonationButton
              recipientId={organisation.id}
              recipientType="organisation"
              state={
                Array.isArray(organisation.states)
                  ? organisation.states[0]
                  : "nearby"
              }
            />
          )}
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-3 gap-4 lg:gap-6 lg:items-start">
          <div className="lg:col-span-1 xl:col-span-2 space-y-4 lg:space-y-6">
            {organisation.serviceoffered?.length > 0 && (
              <div data-tour="org-services" className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden dark:bg-slate-800 dark:border-slate-700">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                  <FileText className="w-4 h-4 text-violet-600" />
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                    Services Offered
                  </p>
                </div>

                <div className="p-4">
                  {isFromDeadPerson || isFromGrave ? (
                    <div className="space-y-2 lg:space-y-0 lg:grid lg:gap-3 xl:grid-cols-2">
                      {serviceItems.map((serviceItem) => {
                        const isSelected = selectedServices.includes(
                          serviceItem.name,
                        );
                        return (
                          <button
                            key={serviceItem.name}
                            type="button"
                            onClick={() =>
                              toggleSelectedService(serviceItem.name)
                            }
                            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border text-left transition-all active:scale-[0.99] ${
                              isSelected
                                ? "border-violet-400 bg-violet-50 dark:border-violet-500 dark:bg-violet-900/30"
                                : "border-slate-200 bg-slate-50 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700/40 lg:hover:border-violet-300 lg:dark:hover:border-violet-500"
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                isSelected
                                  ? "border-violet-500 bg-violet-500"
                                  : "border-slate-300 dark:border-slate-500"
                              }`}
                            >
                              {isSelected && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              )}
                            </div>
                            <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">
                              {serviceItem.name}
                            </span>
                            <span
                              className={`text-sm font-bold ${isSelected ? "text-violet-600 dark:text-violet-300" : "text-slate-500 dark:text-slate-400"}`}
                            >
                              RM {serviceItem.price.toFixed(2)}
                            </span>
                          </button>
                        );
                      })}

                      {selectedServices.length > 0 && (
                        <button
                          onClick={() => setIsQuotationDialogOpen(true)}
                          className="w-full mt-1 h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-500 text-white text-sm font-semibold shadow-lg shadow-violet-200 active:opacity-80 transition-all dark:shadow-none lg:hidden"
                        >
                          {translate("Get Quotation")} ({selectedServices.length} {translate("selected")})
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {organisation.serviceoffered.map((name) => (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-violet-50 border border-violet-100 text-violet-700 dark:bg-violet-900/30 dark:border-violet-800 dark:text-violet-300"
                        >
                          {name}
                          {Number(organisation.serviceprice?.[name] || 0) >
                            0 && (
                            <span className="font-bold">
                              · RM{" "}
                              {Number(organisation.serviceprice?.[name] || 0)}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {organisation.latitude != null &&
              organisation.longitude != null && (
                <div data-tour="org-location" className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden dark:bg-slate-800 dark:border-slate-700">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                    <MapPin className="w-4 h-4 text-violet-600" />
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                      Location
                    </p>
                  </div>
                  <div className="h-56 lg:h-80">
                    <MapBox
                      dataMap={organisation}
                      userLocation={userLocation}
                      pageToUrl="OrganisationDetails"
                    />
                  </div>
                </div>
              )}
          </div>

          <div className="space-y-4 lg:space-y-0 lg:flex lg:flex-col lg:gap-6 lg:sticky lg:top-6">
            <div data-tour="org-contact" className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden dark:bg-slate-800 dark:border-slate-700">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                <Building2 className="w-4 h-4 text-violet-600" />
                <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                  Contact Information
                </p>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {organisation.phone && (
                  <a
                    href={`tel:${organisation.phone}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors dark:hover:bg-slate-700/40"
                  >
                    <div className="w-8 h-8 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0 dark:bg-violet-900/30 dark:border-violet-800">
                      <Phone className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Phone
                      </p>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {organisation.phone}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </a>
                )}
                {organisation.email && (
                  <a
                    href={`mailto:${organisation.email}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors dark:hover:bg-slate-700/40"
                  >
                    <div className="w-8 h-8 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0 dark:bg-violet-900/30 dark:border-violet-800">
                      <Mail className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Email
                      </p>
                      <p className="text-sm font-semibold text-slate-700 truncate dark:text-slate-200">
                        {organisation.email}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </a>
                )}
                {organisation.url && (
                  <a
                    href={organisation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors dark:hover:bg-slate-700/40"
                  >
                    <div className="w-8 h-8 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0 dark:bg-violet-900/30 dark:border-violet-800">
                      <Globe className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Website
                      </p>
                      <p className="text-sm font-semibold text-violet-600 flex items-center gap-1 dark:text-violet-400">
                        Visit <ExternalLink className="w-3 h-3" />
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </a>
                )}
                {organisation.address && (
                  <div className="flex items-start gap-3 px-4 py-3">
                    <div className="w-8 h-8 rounded-full bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0 mt-0.5 dark:bg-violet-900/30 dark:border-violet-800">
                      <MapPin className="w-3.5 h-3.5 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Address
                      </p>
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {organisation.address}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {(isFromDeadPerson || isFromGrave) &&
              organisation.serviceoffered?.length > 0 && (
                <div className="hidden lg:block lg:order-first bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                    <CreditCard className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                      {translate("Quotation")}
                    </p>
                  </div>
                  <div className="p-4 space-y-3">
                    {graveRecord?.name && (
                      <p className="text-xs text-slate-400">
                        {translate("Grave")}:{" "}
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                          {graveRecord.name}
                        </span>
                      </p>
                    )}
                    {selectedServiceItems.length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-400 dark:text-slate-500 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
                        {translate("Choose a service")}
                      </p>
                    ) : (
                      <div className="bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden divide-y divide-slate-100 dark:divide-slate-700">
                        {selectedServiceItems.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between gap-3 px-4 py-2.5"
                          >
                            <span className="text-sm text-slate-700 dark:text-slate-200">
                              {item.name}
                            </span>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              RM {item.price.toFixed(2)}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between px-4 py-2.5">
                          <span className="text-xs text-slate-400">{translate("Subtotal")}</span>
                          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            RM {quotationSubtotal.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-4 py-2.5">
                          <span className="text-xs text-slate-400">{translate("Maintenance Fee")}</span>
                          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            RM {PLATFORM_FEE.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-4 py-3 bg-violet-50 dark:bg-violet-900/30">
                          <span className="text-sm font-bold text-violet-700 dark:text-violet-300">
                            {translate("Total")}
                          </span>
                          <span className="text-base font-bold text-violet-700 dark:text-violet-300 whitespace-nowrap">
                            RM {quotationTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={selectedServices.length === 0}
                      onClick={() => setIsQuotationDialogOpen(true)}
                      className="w-full h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-500 text-white text-sm font-semibold shadow-lg shadow-violet-200 dark:shadow-none hover:from-violet-700 hover:to-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                    >
                      {translate("Get Quotation")}
                      {selectedServices.length > 0 &&
                        ` (${selectedServices.length} ${translate("selected")})`}
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      </div>

      <Dialog
        open={isQuotationDialogOpen}
        onOpenChange={setIsQuotationDialogOpen}
      >
        <DialogContent className="max-w-lg w-[calc(100%-2rem)] max-h-[80vh] overflow-y-auto rounded-2xl p-0 border-0 shadow-2xl bg-white dark:bg-slate-900 lg:max-w-3xl lg:max-h-[85vh]">
          <div className="px-5 pt-5 pb-2 border-b border-slate-100 dark:border-slate-700 lg:px-6 lg:pb-4">
            <DialogTitle className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
              {translate("Quotation")}
            </DialogTitle>
            <p className="text-base font-bold text-slate-800 dark:text-slate-100 lg:text-lg">
              {organisation.name}
            </p>
          </div>

          <div className="px-5 pb-4 space-y-4 lg:px-6 lg:pt-5 lg:pb-6">
            <form className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:items-start" onSubmit={handleSubmit(onSubmit)}>
              <div className="space-y-3 lg:col-start-1 lg:row-start-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                  {translate("Requester Information")}
                </p>
                <TextInputForm
                  name="payername"
                  control={control}
                  label={translate("Name")}
                  required
                  errors={errors}
                />
                <TextInputForm
                  name="payeremail"
                  control={control}
                  label={translate("Email")}
                  isEmail
                  required
                  errors={errors}
                />
                <TextInputForm
                  name="payerphone"
                  control={control}
                  label={translate("Phone")}
                  isPhone
                  required
                  errors={errors}
                />
              </div>

              <div className="space-y-2 lg:col-start-2 lg:row-start-1">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                  {translate("Service")}
                </p>
                {deadPerson?.name && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {translate("For")}:{" "}
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {deadPerson.name}
                    </span>
                  </p>
                )}
                {graveRecord?.name && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {translate("Grave")}:{" "}
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {graveRecord.name}
                    </span>
                  </p>
                )}
                <div className="bg-slate-50 rounded-xl border border-slate-100 overflow-hidden divide-y divide-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:divide-slate-700">
                  {selectedServiceItems.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between px-4 py-3"
                    >
                      <span className="text-sm text-slate-700 dark:text-slate-200">
                        {item.name}
                      </span>
                      <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        RM {item.price.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900">
                    <span className="text-xs text-slate-400">{translate("Subtotal")}</span>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      RM {quotationSubtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900">
                    <span className="text-xs text-slate-400">
                      {translate("Maintenance Fee")}
                    </span>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      RM {PLATFORM_FEE.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-violet-50 dark:bg-violet-900/30">
                    <span className="text-sm font-bold text-violet-700 dark:text-violet-300">
                      {translate("Total")}
                    </span>
                    <span className="text-base font-bold text-violet-700 dark:text-violet-300">
                      RM {quotationTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {isFromGrave && (
                <div className="space-y-3 lg:col-start-1 lg:row-start-2 lg:row-span-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                    {translate("Service Information")}
                  </p>
                  <FileUploadForm
                    name="servicephotourl"
                    control={control}
                    label={translate("Photo / Location Photo")}
                    required
                    errors={errors}
                    bucketName="bucket-grave-service-quotation"
                    handleFileUpload={handleFileUpload}
                    uploading={uploading}
                    translate={translate}
                    isNeedPasteURL={false}
                  />
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      {translate("Brief Description")}
                    </label>
                    <Controller
                      name="servicedescription"
                      control={control}
                      render={({ field }) => (
                        <textarea
                          {...field}
                          rows={3}
                          placeholder={translate("Specify your needs or a brief description...")}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-violet-300 resize-none dark:bg-slate-800 dark:border-slate-600 dark:text-slate-100 dark:placeholder:text-slate-500"
                        />
                      )}
                    />
                  </div>
                </div>
              )}

              {paymentPlatforms.length > 0 && (
                <div className="space-y-2 lg:col-start-2 lg:row-start-2">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                    {translate("Payment Method")}
                  </p>
                  <RadioGroup
                    value={paymentMethod}
                    onValueChange={(v) => setValue("paymentMethod", v)}
                  >
                    <div className="space-y-2">
                      {paymentPlatforms.map((platform) => {
                        const isActive = paymentMethod === platform.code;
                        return (
                          <label
                            key={platform.code}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                              isActive
                                ? "border-violet-400 bg-violet-50 dark:border-violet-500 dark:bg-violet-900/30"
                                : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 lg:hover:border-violet-300"
                            }`}
                          >
                            <RadioGroupItem value={platform.code} />
                            <CreditCard
                              className={`w-4 h-4 ${isActive ? "text-violet-600" : "text-slate-400"}`}
                            />
                            <span
                              className={`text-sm font-semibold ${isActive ? "text-violet-700 dark:text-violet-300" : "text-slate-600 dark:text-slate-300"}`}
                            >
                              {platform.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </RadioGroup>

                  {selectedPlatform && (
                    <div className="space-y-2 mt-2">
                      {selectedPlatform.fields.map((field) =>
                        field.fieldtype === "image" ? (
                          <img
                            key={field.key}
                            src={field.value}
                            alt={field.label}
                            className="max-w-xs rounded-xl border border-slate-100"
                          />
                        ) : (
                          <div
                            key={field.key}
                            className="flex justify-between items-center px-4 py-2.5 bg-slate-50 rounded-xl border border-slate-100 dark:bg-slate-800 dark:border-slate-700"
                          >
                            <span className="text-xs text-slate-400 uppercase tracking-wide">
                              {field.label}
                            </span>
                            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                              {field.value}
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}

              {paymentPlatforms.length === 0 && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400 lg:col-start-2 lg:row-start-2">
                  {translate("Payment method is not configured for this organisation.")}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-500 text-white text-sm font-semibold shadow-lg shadow-violet-200 active:opacity-80 transition-all dark:shadow-none lg:col-start-2 lg:row-start-3 lg:hover:from-violet-700 lg:hover:to-purple-600"
              >
                {translate("Pay Now")}
              </button>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {savePhonePrompt}
    </div>
  );
}
