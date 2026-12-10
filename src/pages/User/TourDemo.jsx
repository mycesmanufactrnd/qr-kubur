// @ts-nocheck
// Demo versions of the Google-sign-in features, opened from the welcome tour
// (UserDashboard) so a new user can try them before signing in.
// ?feature=family | suggestion | kariah
//
// Everything here is local sample data: no tRPC calls, nothing is saved, and
// no real person's details are shown (PDPA — names are generic samples).
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Users,
  Plus,
  User as UserIcon,
  MapPin,
  CheckCircle,
  Sparkles,
  UserPlus,
  Download,
  Landmark,
} from "lucide-react";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import SelectForm from "@/components/forms/SelectForm";
import TextInputForm from "@/components/forms/TextInputForm";
import KariahRegistrationIcon from "@/components/icons/KariahRegistrationIcon";
import { kariahStatusLabel } from "@/components/QariahStatusBadge";
import { showInfo } from "@/components/ToastrNotification";
import { createPageUrl } from "@/utils";
import { translate } from "@/utils/translations";
import { STATES_MY, FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
import { isTourActive } from "@/utils/onboarding";

const SAMPLE_STATE = "Selangor";
const SAMPLE_CEMETERY_ID = "demo-cemetery";
const SAMPLE_DECEASED = [
  { value: "demo-1", label: "Abdullah bin Ismail" },
  { value: "demo-2", label: "Fatimah binti Yusof" },
  { value: "demo-3", label: "Ahmad bin Bakar" },
];

const relationOptions = () =>
  Object.entries(FAMILY_RELATION_LABEL_KEYS).map(([value, key]) => ({
    value,
    label: translate(key),
  }));

const demoToast = () =>
  showInfo(
    translate("Demo only — sign in with Google to save it for real."),
    translate("Demo"),
  );

function DemoBanner({ onContinue, tourActive }) {
  return (
    <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 flex flex-col gap-3 lg:col-start-2 lg:row-start-1">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
            {translate("Demo mode")}
          </p>
          <p className="text-xs text-amber-700/80 dark:text-amber-300/80 leading-relaxed mt-0.5">
            {translate(
              "This is sample data to show how it works. Nothing you do here is saved.",
            )}
          </p>
        </div>
      </div>
      <Button
        onClick={onContinue}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
      >
        {tourActive ? translate("Continue tour") : translate("Back to Main")}
      </Button>
    </div>
  );
}

function HowTo({ steps }) {
  return (
    <ol className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 space-y-2.5 lg:col-start-2 lg:row-start-2 lg:p-5 lg:space-y-3 lg:shadow-sm">
      {steps.map((text, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {i + 1}
          </span>
          <span className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pt-0.5">
            {text}
          </span>
        </li>
      ))}
    </ol>
  );
}

// lg+: each demo's interactive part fills the wide left column, spanning all rail rows
// (the last row is 1fr, so a tall demo never stretches the banner/steps rows)
const DEMO_MAIN = "lg:col-start-1 lg:row-start-1 lg:row-span-3";

// a pulsing ring that points at the button to try next
const PULSE =
  "relative after:content-[''] after:absolute after:-inset-1 after:rounded-[inherit] after:ring-2 after:ring-emerald-400 after:animate-pulse";

/* ------------------------------ Late family members ------------------------------ */

function FamilyDemo() {
  const [members, setMembers] = useState(() => [
    {
      id: 1,
      name: "Abdullah bin Ismail",
      relation: "father",
      grave: translate("Sample Cemetery"),
    },
  ]);
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      state: SAMPLE_STATE,
      grave: SAMPLE_CEMETERY_ID,
      deadpersonId: "",
      relation: "",
    },
  });

  const onSubmit = (data) => {
    const person = SAMPLE_DECEASED.find((p) => p.value === data.deadpersonId);
    setMembers((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: person?.label ?? "-",
        relation: data.relation,
        grave: translate("Sample Cemetery"),
      },
    ]);
    setOpen(false);
    setTried(true);
    reset();
    demoToast();
  };

  return (
    <>
      <HowTo
        steps={[
          translate("Tap Add to add a late family member."),
          translate("Choose the state, cemetery and the deceased."),
          translate("Choose your relation, then tap Save."),
        ]}
      />

      <div className={`space-y-4 ${DEMO_MAIN}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center">
            <Users className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {translate("Your Saved Family Members")}
          </p>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className={`bg-emerald-600 hover:bg-emerald-700 text-white ${tried ? "" : PULSE}`}
        >
          <Plus className="w-4 h-4 mr-2" />
          {translate("Add")}
        </Button>
      </div>

      <div className="space-y-3 lg:space-y-0 lg:grid xl:grid-cols-2 lg:gap-4">
        {members.map((m) => (
          <div
            key={m.id}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-4 flex items-start gap-3 lg:shadow-sm"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 flex items-center justify-center shrink-0">
              <UserIcon className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {m.name}
                </p>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800">
                  {translate(FAMILY_RELATION_LABEL_KEYS[m.relation] ?? "Other")}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                {m.grave}
              </p>
            </div>
          </div>
        ))}
      </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) reset();
          setOpen(v);
        }}
      >
        <DialogContent className="max-w-md dark:bg-slate-800">
          <DialogHeader>
            <DialogTitle>{translate("Add Late Family Member")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SelectForm
              name="state"
              control={control}
              label={translate("State")}
              placeholder={translate("Select state")}
              options={STATES_MY}
              required
              errors={errors}
            />
            <SelectForm
              name="grave"
              control={control}
              label={translate("Cemetery")}
              placeholder={translate("Select Cemetery")}
              options={[
                { value: SAMPLE_CEMETERY_ID, label: translate("Sample Cemetery") },
              ]}
              required
              errors={errors}
            />
            <SelectForm
              name="deadpersonId"
              control={control}
              label={translate("Deceased")}
              placeholder={translate("Select Deceased")}
              options={SAMPLE_DECEASED}
              required
              errors={errors}
            />
            <SelectForm
              name="relation"
              control={control}
              label={translate("Relation")}
              placeholder={translate("Select relation")}
              options={relationOptions()}
              required
              errors={errors}
            />
            <DialogFooter>
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {translate("Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ---------------------------------- Suggestion ---------------------------------- */

function SuggestionDemo({ onContinue, tourActive }) {
  const [submitted, setSubmitted] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      type: "person",
      state: SAMPLE_STATE,
      grave: SAMPLE_CEMETERY_ID,
      entityId: "demo-3",
      suggestedchanges: translate(
        "The name should be Ahmad bin Abu, not Ahmad bin Bakar",
      ),
      reason: translate("The name on the tombstone is Ahmad bin Abu"),
    },
  });

  if (submitted) {
    return (
      <Card className={`border-0 shadow-lg dark:bg-gray-800 ${DEMO_MAIN}`}>
        <CardContent className="p-8 text-center lg:py-12">
          <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-emerald-600 dark:text-emerald-300" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {translate("Suggestion Submitted!")}
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-2">
            {translate(
              "Your suggestion has been submitted to the admin for review. We will notify you after the review is complete.",
            )}
          </p>
          <p className="text-xs text-amber-600 dark:text-amber-400 mb-6">
            {translate("Demo only — sign in with Google to save it for real.")}
          </p>
          <Button
            onClick={onContinue}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {tourActive ? translate("Continue tour") : translate("Back to Main")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <HowTo
        steps={[
          translate("Found a wrong name or grave record? Choose the record."),
          translate("Write the correct details and the reason."),
          translate("Submit — an admin reviews it and notifies you."),
        ]}
      />

      <form onSubmit={handleSubmit(() => setSubmitted(true))} className={DEMO_MAIN}>
        <Card className="border-0 shadow-sm dark:bg-gray-800">
          <CardContent className="p-4 space-y-4 lg:p-6 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-x-5 xl:gap-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-700/50 rounded-xl p-2.5 xl:col-span-2">
              {translate("Your name and email are filled in from your Google account.")}
            </p>
            <SelectForm
              name="type"
              control={control}
              label={translate("Record Type")}
              placeholder={translate("Select Record Type")}
              options={[
                { value: "person", label: translate("Record Person") },
                { value: "grave", label: translate("Record Grave") },
              ]}
              required
              errors={errors}
            />
            <SelectForm
              name="state"
              control={control}
              label={translate("State")}
              placeholder={translate("Select state")}
              options={STATES_MY}
              required
              errors={errors}
            />
            <SelectForm
              name="grave"
              control={control}
              label={translate("Select Grave")}
              placeholder={translate("Select nearby grave")}
              options={[
                { value: SAMPLE_CEMETERY_ID, label: translate("Sample Cemetery") },
              ]}
              required
              errors={errors}
            />
            <SelectForm
              name="entityId"
              control={control}
              label={translate("Select Deceased")}
              placeholder={translate("Select Deceased")}
              options={SAMPLE_DECEASED}
              required
              errors={errors}
            />
            <TextInputForm
              name="suggestedchanges"
              control={control}
              label={translate("Suggested Changes")}
              placeholder={translate("Specify Correction...")}
              isTextArea
              rows={3}
              required
              errors={errors}
            />
            <TextInputForm
              name="reason"
              control={control}
              label={translate("Reason / Justification")}
              placeholder={translate("Reason...")}
              isTextArea
              rows={2}
              required
              errors={errors}
            />
            <div className="flex justify-end xl:col-span-2">
              <Button type="submit" className={PULSE}>
                {translate("Submit Suggestion")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}

/* --------------------------------- Enrolled mosque --------------------------------- */

function KariahDemo() {
  const members = [
    {
      id: 1,
      label: translate("Kariah Member"),
      name: translate("Your Name"),
      status: "approved",
    },
    {
      id: 2,
      label: translate(FAMILY_RELATION_LABEL_KEYS.spouse ?? "Spouse"),
      name: "Aminah binti Hassan",
      status: "pending",
    },
  ];
  const statusColors = {
    approved: { bg: "#dcfce7", color: "#15803d" },
    pending: { bg: "#fef3c7", color: "#b45309" },
  };

  return (
    <>
      <HowTo
        steps={[
          translate("Register once as a Kariah member of your mosque."),
          translate("Add your family members under your registration."),
          translate("After the mosque approves it, download your registration slip."),
        ]}
      />

      <div className={`space-y-4 ${DEMO_MAIN}`}>
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="relative h-28 flex items-center justify-center bg-gradient-to-br from-[#063d2e] via-[#0d7a58] to-[#10956a] lg:h-36">
          <Landmark className="w-9 h-9 text-white/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <p className="absolute left-4 right-4 bottom-2.5 text-white text-base font-bold">
            {translate("Sample Mosque")}
          </p>
        </div>
        {members.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-3 px-4 py-3 border-t border-slate-100 dark:border-slate-700 first:border-t-0"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-slate-700 flex items-center justify-center shrink-0">
              <KariahRegistrationIcon className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                {m.label}
              </p>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                {m.name}
              </p>
            </div>
            <span
              className="text-[9px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg shrink-0"
              style={{
                background: statusColors[m.status].bg,
                color: statusColors[m.status].color,
              }}
            >
              {kariahStatusLabel(m.status)}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 xl:grid-cols-2 xl:gap-3">
        <Button
          onClick={demoToast}
          className={`bg-emerald-600 hover:bg-emerald-700 text-white ${PULSE}`}
        >
          <UserPlus className="w-4 h-4 mr-2" />
          {translate("Add Family Member")}
        </Button>
        <Button variant="outline" onClick={demoToast} className="dark:bg-slate-800 lg:dark:border-slate-600 lg:dark:hover:bg-slate-700">
          <Download className="w-4 h-4 mr-2" />
          {translate("Download Registration Slip")}
        </Button>
      </div>
      </div>
    </>
  );
}

/* ------------------------------------- Page ------------------------------------- */

const FEATURES = {
  family: { title: "Late Family Members", Component: FamilyDemo },
  suggestion: { title: "Suggestion", Component: SuggestionDemo },
  kariah: { title: "Enrolled Mosques", Component: KariahDemo },
};

export default function TourDemo() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const feature = FEATURES[searchParams.get("feature")] ?? FEATURES.family;
  const tourActive = isTourActive();

  // back to the dashboard, where the tour resumes at its next step
  const onContinue = () => {
    if (location.key !== "default") navigate(-1);
    else navigate(createPageUrl("UserDashboard"), { replace: true });
  };

  const { Component } = feature;

  return (
    <div className="min-h-screen pb-24 dark:bg-slate-900 lg:pb-12 lg:dark:bg-transparent">
      <BackNavigation title={translate(feature.title)} />
      {/* lg+: demo on the left, demo banner + steps as a rail on the right */}
      <div className="max-w-2xl mx-auto px-3 space-y-4 lg:max-w-6xl lg:px-0 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-6 lg:gap-y-4 lg:items-start">
        <DemoBanner onContinue={onContinue} tourActive={tourActive} />
        <Component onContinue={onContinue} tourActive={tourActive} />
      </div>
    </div>
  );
}
