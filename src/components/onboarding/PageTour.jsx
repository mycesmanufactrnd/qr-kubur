// @ts-nocheck
// A page's short walkthrough (pageTours.jsx). Two ways in:
//  1. From the welcome tour's "Show me": the page opens with the walkthrough pending; at
//     the end (or "Back to tour") it returns to the dashboard, where the welcome tour resumes.
//  2. From the page's own "?" button (<TourHelpButton id="…" /> in the page header): after
//     a confirm dialog it runs on its own and simply closes at the end.
// Drop <PageTour id="PageName" /> anywhere in the page; the parts it points at carry
// data-tour="…" attributes. Steps whose part isn't on screen are skipped.
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { translate } from "@/utils/translations";
import { createPageUrl } from "@/utils";
import { endPageTour, isTourActive, pendingPageTour } from "@/utils/onboarding";
import ConfirmDialog from "@/components/ConfirmDialog";
import AppTour from "./AppTour";
import { getPageTour } from "./pageTours";

const WAIT_STEP_MS = 250;
const WAIT_MAX_TRIES = 14; // ~3.5 s for lists / location to load
const START_EVENT = "pagetour:start";

export default function PageTour({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [steps, setSteps] = useState(null);
  const [mode, setMode] = useState(null); // "welcome" | "manual"

  // 1. sent here by the welcome tour
  useEffect(() => {
    if (pendingPageTour() !== id || !isTourActive()) return undefined;
    const tour = getPageTour(id);
    if (!tour) return undefined;
    const targets = tour.filter((s) => s.target).map((s) => s.target);
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      const ready = targets.every((t) => document.querySelector(`[data-tour="${t}"]`));
      if (ready || tries >= WAIT_MAX_TRIES) {
        clearInterval(timer);
        setMode("welcome");
        setSteps(tour);
      }
    }, WAIT_STEP_MS);
    return () => clearInterval(timer);
  }, [id]);

  // 2. the page's "?" button
  useEffect(() => {
    const onStart = (e) => {
      if (e.detail !== id) return;
      const tour = getPageTour(id);
      if (!tour) return;
      setMode("manual");
      setSteps(tour);
    };
    window.addEventListener(START_EVENT, onStart);
    return () => window.removeEventListener(START_EVENT, onStart);
  }, [id]);

  if (!steps) return null;

  const close = () => {
    setSteps(null);
    if (mode !== "welcome") return;
    endPageTour();
    if (location.key !== "default") navigate(-1);
    else navigate(createPageUrl("UserDashboard"), { replace: true });
  };

  return (
    <AppTour
      key={mode}
      steps={steps}
      finishLabel={mode === "welcome" ? translate("Continue tour") : translate("Finish")}
      skipLabel={mode === "welcome" ? translate("Back to tour") : translate("Close")}
      onClose={close}
    />
  );
}

/** Round "?" for the page header: confirm, then run this page's walkthrough. */
export function TourHelpButton({ id }) {
  const [open, setOpen] = useState(false);
  if (!getPageTour(id)) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={translate("Page guide")}
        title={translate("Page guide")}
        className="w-8 h-8 shrink-0 rounded-full border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 text-sm font-bold flex items-center justify-center shadow-sm active:scale-95 transition"
      >
        ?
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={translate("Page guide")}
        description={translate("Start a short tour of this page?")}
        confirmText={translate("Start tour")}
        cancelText={translate("Cancel")}
        onConfirm={() => {
          setOpen(false);
          // let the dialog close before the spotlight measures the page
          setTimeout(() => window.dispatchEvent(new CustomEvent(START_EVENT, { detail: id })), 250);
        }}
        isMobile
      />
    </>
  );
}
