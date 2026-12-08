const ONBOARDING_PERMISSIONS_KEY = "onboardingPermissionsDone";

// Fired once the fresh-install location + notification prompts are answered,
// so the welcome tour can start without fighting an Android permission dialog.
export const ONBOARDING_PERMISSIONS_DONE_EVENT = "onboardingPermissionsDone";

// Persists across app opens (not sessionStorage) — this is a once-ever, first
// install flag, not a per-session one.
export const isOnboardingPermissionsDone = () =>
  localStorage.getItem(ONBOARDING_PERMISSIONS_KEY) === "1";

export const markOnboardingPermissionsDone = () => {
  localStorage.setItem(ONBOARDING_PERMISSIONS_KEY, "1");
  window.dispatchEvent(new Event(ONBOARDING_PERMISSIONS_DONE_EVENT));
};

// ---------------------------------------------------------------------------
// Welcome tour (UserDashboard, public users only).
//
// pending  → the tour should run (fresh install, or "Replay app tour" in Settings)
// done     → finished OR skipped; both count as seen, so it never auto-runs again
// step     → step id to resume at after the user comes back from a demo page
// ---------------------------------------------------------------------------
const TOUR_PENDING_KEY = "onboardingTourPending";
const TOUR_DONE_KEY = "onboardingTourDone";
const TOUR_STEP_KEY = "onboardingTourStep";

const safeGet = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const safeSet = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — the tour just won't persist */
  }
};
const safeRemove = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

/**
 * Call during UserDashboard's first render, BEFORE useFirstInstallPermissions
 * marks the permissions done: a device that has never finished the permission
 * prompts is a fresh install, so queue the tour for it. Existing users (who
 * already answered the prompts before the tour existed) are not queued.
 */
export const queueTourForFreshInstall = () => {
  if (!isOnboardingPermissionsDone() && safeGet(TOUR_DONE_KEY) !== "1") {
    safeSet(TOUR_PENDING_KEY, "1");
  }
};

export const isTourActive = () =>
  safeGet(TOUR_PENDING_KEY) === "1" && safeGet(TOUR_DONE_KEY) !== "1";

export const getTourResumeStep = () => safeGet(TOUR_STEP_KEY);

export const setTourResumeStep = (stepId: string) =>
  safeSet(TOUR_STEP_KEY, stepId);

/** Finished or skipped — either way the user has seen the tour. */
export const markTourDone = () => {
  safeSet(TOUR_DONE_KEY, "1");
  safeRemove(TOUR_PENDING_KEY);
  safeRemove(TOUR_STEP_KEY);
  safeRemove(PAGE_TOUR_KEY);
};

// "Show me" on a dashboard tour step opens the real page and runs that page's short
// walkthrough (components/onboarding/PageTour.jsx), keyed by the page name.
const PAGE_TOUR_KEY = "onboardingPageTour";
export const startPageTour = (pageId: string) => safeSet(PAGE_TOUR_KEY, pageId);
export const pendingPageTour = () => safeGet(PAGE_TOUR_KEY);
export const endPageTour = () => safeRemove(PAGE_TOUR_KEY);

/** "Replay app tour" in Settings. */
export const restartTour = () => {
  safeRemove(TOUR_DONE_KEY);
  safeRemove(TOUR_STEP_KEY);
  safeSet(TOUR_PENDING_KEY, "1");
};

/**
 * The tour is for public users. Staff/admins log in with a password, which
 * stores `appUserAuth` (see useAdminAccess in utils/auth.ts).
 */
export const hasStaffSession = () => {
  try {
    return !!(
      sessionStorage.getItem("appUserAuth") ||
      localStorage.getItem("appUserAuth")
    );
  } catch {
    return false;
  }
};
