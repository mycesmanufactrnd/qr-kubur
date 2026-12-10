// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import {
  BookOpen,
  Star,
  MapPin,
  Landmark,
  MoonStar,
  Moon,
  Sun,
  ChevronRight,
  HelpCircle,
  Calendar,
  BadgeCheck,
  Loader2,
} from "lucide-react";
import { App as CapacitorApp } from "@capacitor/app";
import { createPageUrl, resolveFileUrl } from "@/utils";
import { translate } from "@/utils/translations";
import { getStoredGoogleUser } from "@/utils/auth";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import GraveServiceIcon from "@/components/icons/GraveServiceIcon";
import TahlilIcon from "@/components/icons/TahlilIcon";
import FamilyTreeIcon from "@/components/icons/FamilyTreeIcon";
import FoldedMapIcon from "@/components/icons/FoldedMapIcon";
import KariahRegistrationIcon from "@/components/icons/KariahRegistrationIcon";
import TahfizIcon from "@/components/icons/TahfizIcon";
import MosqueIcon from "@/components/icons/MosqueIcon";
import HeritageHouseIcon from "@/components/icons/HeritageHouseIcon";
import FuneralGuideIcon from "@/components/icons/FuneralGuideIcon";
import FuneralRequestIcon from "@/components/icons/FuneralRequestIcon";
import ConfirmDialog from "@/components/ConfirmDialog";
import { HIJRI_MONTHS, FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
// import { DraggableFloatingButton } from "@/components/mobile/DraggableFloatingButton"; // no longer needed — favorites now live on their own page
import doaBanners from "./DailyDoaBanner";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useFirstInstallPermissions } from "@/hooks/useFirstInstallPermissions";
import AppTour from "@/components/onboarding/AppTour";
import {
  ONBOARDING_PERMISSIONS_DONE_EVENT,
  isOnboardingPermissionsDone,
  queueTourForFreshInstall,
  isTourActive,
  hasStaffSession,
  getTourResumeStep,
  setTourResumeStep,
  markTourDone,
  startPageTour,
  restartTour,
} from "@/utils/onboarding";
import {
  useMyKariahMembership,
  kariahStatusOf,
} from "@/mutations/useDeathCharityMemberMutations";
import { kariahStatusLabel } from "@/components/QariahStatusBadge";

// The custom icons (components/icons/) are detailed solid shapes; at lucide's 22px they read as
// small in the 52px quick-action tile (and the 46px list-row box), so they're drawn larger.
const DETAILED_ICON_SIZE = 34;
const DETAILED_ROW_ICON_SIZE = 28;

// dashboard-badge colours for a kariah registration's status
const KARIAH_STATUS_COLORS = {
  approved: { bg: "#dcfce7", color: "#15803d" },
  pending: { bg: "#fef3c7", color: "#b45309" },
};

const todayDoa =
  doaBanners[Math.floor(Date.now() / 86400000) % doaBanners.length];

// Google-sign-in features: during the welcome tour they open a demo page
// (pages/User/TourDemo.jsx) with sample data instead of the sign-in gate.
const DEMO_FEATURE_BY_PAGE = {
  FamilyTree: "family",
  SubmitSuggestion: "suggestion",
  MyKariahMosques: "kariah",
};

function getHijriDate(gregorianDate) {
  const islamicEpoch = 1948440;
  const julianDay = Math.floor(gregorianDate.getTime() / 86400000) + 2440588;
  const islamicYear = Math.floor(((julianDay - islamicEpoch) * 30) / 10631) + 1;
  const temp =
    julianDay - Math.floor(((islamicYear - 1) * 10631) / 30) - islamicEpoch;
  const islamicMonth = Math.min(12, Math.ceil(temp / 29.5));
  const islamicDay = Math.max(1, Math.ceil(temp - (islamicMonth - 1) * 29.5));
  return { year: islamicYear, month: islamicMonth, day: islamicDay };
}

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Outfit:wght@300;400;500;600;700;800&display=swap');

  * { box-sizing: border-box; }

  .db {
    font-family: 'Outfit', sans-serif;
    min-height: 100vh;
    background: #f8f5f0;
    padding-bottom: 90px;
    overflow-x: hidden;
  }

  .db-hero {
    position: relative;
    background: linear-gradient(160deg, #063d2e 0%, #0a5c42 35%, #0d7a58 65%, #10956a 100%);
    padding: 32px 20px 100px;
    overflow: hidden;
  }

  .db-geo {
    position: absolute; inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.04'%3E%3Cpath d='M40 0l5 15h15l-12 9 5 15-13-9-13 9 5-15-12-9h15zM0 40l5 15h15l-12 9 5 15-13-9-13 9 5-15-12-9h15zM80 40l5 15h15l-12 9 5 15-13-9-13 9 5-15-12-9h15z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
    pointer-events: none;
  }

  .db-crescent {
    position: absolute;
    right: -30px; top: -30px;
    width: 200px; height: 200px;
    border-radius: 50%;
    background: transparent;
    box-shadow: -35px 10px 0 0 rgba(255,255,255,0.06);
    pointer-events: none;
  }

  .db-orb {
    position: absolute;
    left: -60px; bottom: 20px;
    width: 200px; height: 200px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(32,210,140,0.18) 0%, transparent 70%);
    pointer-events: none;
  }

  .db-toprow {
    display: flex; align-items: center; justify-content: space-between;
    position: relative; z-index: 1;
  }
  .db-greeting { font-size: 11px; color: rgba(255,255,255,0.55); letter-spacing: 1px; text-transform: uppercase; margin-bottom: 2px; }
  .db-appname { font-size: 26px; font-weight: 800; color: #fff; letter-spacing: -0.8px; line-height: 1; }
  .db-tagline { font-size: 10.5px; color: rgba(255,255,255,0.5); margin-top: 3px; letter-spacing: 0.4px; }

  .db-moonbtn {
    width: 44px; height: 44px; border-radius: 50%;
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.2);
    display: flex; align-items: center; justify-content: center;
    backdrop-filter: blur(8px);
    position: relative; z-index: 1;
  }

  .db-ayah-banner {
    position: relative; z-index: 1;
    margin-top: 20px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.15);
    border-radius: 18px;
    padding: 16px 18px;
    backdrop-filter: blur(6px);
    overflow: hidden;
  }
  .db-arabic { font-family: 'Amiri', serif; font-size: 20px; color: rgba(255,255,255,0.92); direction: rtl; text-align: right; line-height: 1.6; }
  .db-trans { font-size: 11px; color: rgba(255,255,255,0.55); font-style: italic; margin-top: 6px; line-height: 1.5; }
  .db-ref { display: inline-block; font-size: 9px; color: rgba(255,255,255,0.35); margin-top: 4px; background: rgba(255,255,255,0.08); padding: 2px 8px; border-radius: 10px; letter-spacing: 0.5px; }

  .db-quick-wrap {
    position: relative; z-index: 10;
    margin: -54px 16px 0;
    background: #fff;
    border-radius: 26px;
    padding: 18px 16px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.12), 0 4px 16px rgba(0,0,0,0.06);
    border: 1px solid rgba(0,0,0,0.04);
  }
  .db-quick-title {
    font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase;
    color: #b0b8c4; margin-bottom: 14px;
  }
  .db-quick-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 10px; }

  .db-qbtn {
    display: flex; flex-direction: column; align-items: center; gap: 9px;
    text-decoration: none; -webkit-tap-highlight-color: transparent;
    transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1);
    border: none; background: transparent; padding: 0; font: inherit;
    text-align: inherit; cursor: pointer;
  }
  .db-qbtn:active { transform: scale(0.88); }

  .db-qicon {
    width: 52px; height: 52px; border-radius: 16px;
    display: flex; align-items: center; justify-content: center;
    position: relative; overflow: hidden;
  }
  .db-qicon::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.25) 0%, transparent 60%);
    border-radius: inherit;
  }
  .db-qlabel { font-size: 10px; font-weight: 600; color: #4b5563; text-align: center; line-height: 1.3; }

  .db-body { padding: 22px 16px 0; }

  .db-sec { margin-bottom: 28px; }

  /* ── Section header ── */
  .db-ns-head {
    display: flex; align-items: center; gap: 8px;
    margin-bottom: 14px;
  }
  .db-ns-dot { width: 8px; height: 8px; border-radius: 50%; }
  .db-ns-label { font-size: 14px; font-weight: 700; color: #111827; letter-spacing: -0.2px; }

  /* ── Feature card (full-width gradient) ── */
  .db-feat-card {
    border-radius: 22px;
    padding: 22px 20px 18px;
    min-height: 132px;
    display: flex; flex-direction: column; justify-content: space-between;
    text-decoration: none; overflow: hidden; position: relative;
    margin-bottom: 10px;
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.18s;
  }
  .db-feat-card:active { transform: scale(0.97); }
  .db-feat-eyebrow {
    font-size: 10px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase;
    color: rgba(255,255,255,0.6); margin-bottom: 4px;
  }
  .db-feat-title { font-size: 21px; font-weight: 800; color: #fff; letter-spacing: -0.5px; line-height: 1.2; }
  .db-feat-sub { font-size: 11.5px; color: rgba(255,255,255,0.65); margin-top: 4px; }
  .db-feat-cta {
    margin-top: 14px;
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.25);
    border-radius: 14px; padding: 6px 14px;
    font-size: 11px; font-weight: 600; color: #fff; width: fit-content;
  }
  .db-feat-bg-icon {
    position: absolute; right: -8px; bottom: -8px;
    opacity: 0.07; pointer-events: none; user-select: none;
  }
  .db-feat-shine {
    position: absolute; top: -30px; right: -30px;
    width: 140px; height: 140px; border-radius: 50%;
    background: rgba(255,255,255,0.1); pointer-events: none;
  }

  /* ── Row card (white, icon + text + chevron) ── */
  .db-row-card {
    background: #fff;
    border-radius: 18px;
    padding: 14px 16px;
    display: flex; align-items: center; gap: 14px;
    text-decoration: none; overflow: hidden; position: relative;
    border: 1.5px solid #f0ede8;
    box-shadow: 0 2px 14px rgba(0,0,0,0.05);
    transition: transform 0.18s;
    -webkit-tap-highlight-color: transparent;
    margin-bottom: 8px;
  }
  .db-row-card:active { transform: scale(0.97); }
  .db-row-card:last-child { margin-bottom: 0; }

  .db-row-icon {
    width: 46px; height: 46px; border-radius: 15px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .db-row-info { flex: 1; }
  .db-row-badge {
    display: inline-block; font-size: 9px; font-weight: 700; letter-spacing: 0.5px;
    text-transform: uppercase; padding: 2px 8px; border-radius: 8px; margin-bottom: 3px;
  }
  .db-row-title { font-size: 14px; font-weight: 700; color: #111827; line-height: 1.3; }
  .db-row-sub { font-size: 11px; color: #9ca3af; margin-top: 1px; }
  .db-row-arrow { color: #d1d5db; flex-shrink: 0; }

  .db-row-accent { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; border-radius: 18px 0 0 18px; }

  /* ── Animations ── */
  @keyframes fadeSlideUp {
    from { opacity: 0; transform: translateY(18px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes floatMoon {
    0%, 100% { transform: translateY(0px) rotate(0deg); }
    50%       { transform: translateY(-4px) rotate(5deg); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }

  .db-hero  { animation: fadeSlideUp 0.5s ease both; }
  .db-quick-wrap { animation: fadeSlideUp 0.5s 0.1s ease both; }
  .db-sec:nth-child(1) { animation: fadeSlideUp 0.5s 0.15s ease both; }
  .db-sec:nth-child(2) { animation: fadeSlideUp 0.5s 0.22s ease both; }
  .db-sec:nth-child(3) { animation: fadeSlideUp 0.5s 0.29s ease both; }

  .db-moonbtn svg { animation: floatMoon 3s ease-in-out infinite; }

  .db-shimmer-badge {
    background: linear-gradient(90deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0.15) 100%);
    background-size: 200% auto;
    animation: shimmer 2.5s linear infinite;
  }

  /* ── Dark mode ── */
  .dark .db { background: #0f172a; }

  .dark .db-quick-wrap {
    background: #1e293b;
    border-color: rgba(255,255,255,0.05);
    box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 4px 16px rgba(0,0,0,0.25);
  }
  .dark .db-quick-title { color: #475569; }
  .dark .db-qlabel { color: #94a3b8; }

  .dark .db-ns-label { color: #f1f5f9; }

  .dark .db-row-card {
    background: #1e293b;
    border-color: #334155;
    box-shadow: 0 2px 14px rgba(0,0,0,0.3);
  }
  .dark .db-row-icon { background: #334155 !important; }
  .dark .db-row-title { color: #f1f5f9; }
  .dark .db-row-sub { color: #64748b; }
  .dark .db-row-arrow { color: #475569; }

  /* Masjid Berdaftar: one card per mosque (banner links to mosque, one row per member) */
  .db-mem-scroll {
    display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory;
    scrollbar-width: none; padding-bottom: 2px;
  }
  .db-mem-scroll::-webkit-scrollbar { display: none; }
  .db-mem-card {
    flex: 0 0 100%; scroll-snap-align: start; background: #fff; border-radius: 20px;
    overflow: hidden; border: 1px solid rgba(0,0,0,0.04); box-shadow: 0 2px 14px rgba(0,0,0,0.06);
  }
  .db-mem-scroll.is-multi .db-mem-card { flex-basis: 86%; }
  .db-mem-banner {
    position: relative; height: 112px; text-decoration: none;
    background: linear-gradient(135deg, #063d2e 0%, #0d7a58 55%, #10956a 100%);
    display: flex; align-items: center; justify-content: center;
  }
  .db-mem-banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .db-mem-shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,0.7), rgba(0,0,0,0.05) 65%); }
  .db-mem-pill {
    flex-shrink: 0; font-size: 9px; font-weight: 700; letter-spacing: 0.5px;
    text-transform: uppercase; padding: 3px 9px; border-radius: 8px;
  }
  .db-mem-name {
    position: absolute; left: 14px; right: 14px; bottom: 10px;
    color: #fff; font-size: 16px; font-weight: 700; line-height: 1.25;
  }
  .db-mem-body {
    display: flex; align-items: center; gap: 12px; padding: 12px 14px;
    text-decoration: none; color: inherit;
  }
  .db-mem-body + .db-mem-body { border-top: 1px solid rgba(0,0,0,0.06); }
  .db-mem-avatar {
    width: 36px; height: 36px; border-radius: 12px; background: #e7f6ef;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .db-mem-label { font-size: 10px; font-weight: 600; letter-spacing: 0.5px; text-transform: uppercase; color: #0d7a58; }
  .db-mem-who { font-size: 14px; font-weight: 700; color: #111827; line-height: 1.3; }
  .db-mem-meta { font-size: 11px; color: #9ca3af; margin-top: 2px; display: flex; flex-wrap: wrap; gap: 2px 10px; }
  .dark .db-mem-card { background: #1e293b; border-color: #334155; box-shadow: 0 2px 14px rgba(0,0,0,0.3); }
  .dark .db-mem-body + .db-mem-body { border-top-color: #334155; }
  .dark .db-mem-avatar { background: #334155; }
  .dark .db-mem-label { color: #34d399; }
  .dark .db-mem-who { color: #f1f5f9; }
  .dark .db-mem-meta { color: #64748b; }

  /* ── Wide screens (lg = 1024px+: web, tablet held sideways) ─────────────
     Everything below only matches at 1024px and up, so the phone / upright-tablet layout
     above is untouched. The hero stays full-bleed; content sits in a centred 1180px column
     (--db-gutter). Layout gives the dashboard the full width beside DesktopSidebar. */
  .db-duo { display: contents; } /* date + emergency cards: no box of its own on phones */

  @media (min-width: 1024px) {
    .db {
      --db-gutter: max(32px, calc((100% - 1180px) / 2));
      padding-bottom: 56px;
    }

    .db-hero { padding: 44px var(--db-gutter) 132px; }
    .db-greeting { font-size: 12px; letter-spacing: 1.4px; }
    .db-appname { font-size: 38px; letter-spacing: -1.2px; }
    .db-tagline { font-size: 13px; margin-top: 6px; }
    .db-ayah-banner { margin-top: 28px; padding: 22px 28px; border-radius: 22px; }
    .db-arabic { font-size: 28px; }
    .db-trans { font-size: 13px; }
    .db-ref { font-size: 10px; }

    .db-quick-wrap {
      margin: -80px var(--db-gutter) 0;
      padding: 24px 24px 22px;
      border-radius: 28px;
    }
    .db-quick-title { font-size: 11px; margin-bottom: 14px; padding-left: 8px; }
    .db-quick-grid { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 8px; }
    .db-qbtn { padding: 12px 4px 10px; border-radius: 18px; }
    .db-qbtn:hover { background: #f3f7f5; }
    .dark .db-qbtn:hover { background: #273449; }
    .db-qicon { width: 60px; height: 60px; border-radius: 18px; transition: transform 0.2s ease, box-shadow 0.2s ease; }
    .db-qbtn:hover .db-qicon { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(0,0,0,0.14); }
    .db-qlabel { font-size: 12.5px; }

    .db-duo { display: block; margin: 0 var(--db-gutter); }
    .db-duo > div { margin: 20px 0 0; }

    .db-body {
      padding: 32px var(--db-gutter) 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 24px;
      align-items: start;
    }
    .db-body > .db-sec:nth-child(3) { grid-column: 1 / -1; } /* My Kariah Members: full width */
    .db-sec { margin-bottom: 32px; }
    .db-ns-label { font-size: 16px; }

    .db-feat-card { min-height: 152px; padding: 26px 26px 22px; }
    .db-feat-card:hover { transform: translateY(-2px); }
    .db-feat-title { font-size: 24px; }
    .db-feat-sub { font-size: 13px; }
    .db-row-card { padding: 16px 18px; }
    .db-row-card:hover { transform: translateY(-1px); box-shadow: 0 8px 24px rgba(0,0,0,0.08); }
    .db-row-title { font-size: 15px; }
    .db-row-sub { font-size: 12px; }

    .db-mem-scroll {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
      overflow: visible;
    }
    .db-mem-card, .db-mem-scroll.is-multi .db-mem-card { flex-basis: auto; }
    .db-mem-banner { height: 128px; }
  }

  /* 1400px+: room for the date card and the emergency card side by side (the date card needs
     ~690px or a long Hijri month such as "Jumada al-Thani" wraps onto two lines) */
  @media (min-width: 1400px) {
    .db-duo {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: 16px;
      margin-top: 20px;
    }
    .db-duo > div { margin: 0; }
    .db-duo > div > a { height: 100%; }
  }
`;

const G = {
  forest: "linear-gradient(140deg, #0d6b50 0%, #14a07a 100%)",
  ocean: "linear-gradient(140deg, #1a5fb4 0%, #3584e4 100%)",
  violet: "linear-gradient(140deg, #5e2ced 0%, #9141ac 100%)",
  sunset: "linear-gradient(140deg, #e01b24 0%, #f57800 100%)",
  teal: "linear-gradient(140deg, #00827a 0%, #26c2bc 100%)",
  amber: "linear-gradient(140deg, #c97000 0%, #f5a623 100%)",
  rose: "linear-gradient(140deg, #c01c28 0%, #e66100 100%)",
  indigo: "linear-gradient(140deg, #1c71d8 0%, #613583 100%)",
  pine: "linear-gradient(140deg, #1b5e3b 0%, #26a269 100%)",
  crimson: "linear-gradient(140deg, #a51d2d 0%, #c061cb 100%)",
  sapphire: "linear-gradient(140deg, #1565c0 0%, #0097a7 100%)",
};

export default function UserDashboard() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "light",
  );
  const [googleUser, setGoogleUser] = useState(() => getStoredGoogleUser());
  const [googleAuthGateOpen, setGoogleAuthGateOpen] = useState(false);
  const [nextGoogleLoginPage, setNextGoogleLoginPage] = useState(null);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const { pullY, refreshing, threshold } = usePullToRefresh();
  // Runs during the first render, i.e. before useFirstInstallPermissions'
  // effect marks the prompts answered — that is how a fresh install is told
  // apart from an existing user.
  useState(() => queueTourForFreshInstall());
  useFirstInstallPermissions();
  const [tourOpen, setTourOpen] = useState(false);
  const tourOpenRef = useRef(false);
  tourOpenRef.current = tourOpen;
  const [signInMessage, setSignInMessage] = useState("");
  const [tourConfirmOpen, setTourConfirmOpen] = useState(false);
  // the signed-in Google user's kariah membership (pending or approved)
  const { data: myKariah } = useMyKariahMembership();
  // main member + family, one card per mosque (members can sit at different mosques)
  const enrolledMosques = [];
  [myKariah, ...(myKariah?.family ?? [])].forEach((m, i) => {
    if (!m?.mosque?.id) return;
    let group = enrolledMosques.find((g) => g.mosque.id === m.mosque.id);
    if (!group) {
      group = { mosque: m.mosque, members: [] };
      enrolledMosques.push(group);
    }
    group.members.push({ ...m, isMain: i === 0 });
  });
  const todayDate = new Date();
  const todayHijri = getHijriDate(todayDate);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // ── Welcome tour (public users only) ──────────────────────────────────
  // Starts on a fresh install (or after "Replay app tour" in Settings). On
  // Android it waits until the location + notification prompts are answered,
  // since a permission dialog would sit on top of it.
  useEffect(() => {
    if (!isTourActive() || hasStaffSession()) return;
    let timer;
    const start = () => {
      timer = setTimeout(() => setTourOpen(true), 600);
    };
    if (!Capacitor.isNativePlatform() || isOnboardingPermissionsDone()) {
      start();
    } else {
      window.addEventListener(ONBOARDING_PERMISSIONS_DONE_EVENT, start, {
        once: true,
      });
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener(ONBOARDING_PERMISSIONS_DONE_EVENT, start);
    };
  }, []);

  const openSignIn = (page, message = "") => {
    setNextGoogleLoginPage(page);
    setSignInMessage(message);
    setGoogleAuthGateOpen(true);
  };

  // Finished or skipped: both count as "seen", so it never auto-runs again.
  // Either way, offer the Google sign-in (closing it is fine — every gated
  // feature still asks again later).
  const closeTour = () => {
    markTourDone();
    setTourOpen(false);
    if (!getStoredGoogleUser()?.id) {
      openSignIn(
        null,
        translate(
          "Sign in with Google to save your late family members, register as a Kariah member and send suggestions.",
        ),
      );
    }
  };

  // demo: { page, kind } — "page" opens the real page with its walkthrough
  // (components/onboarding/pageTours.jsx); "sample" opens the sample-data TourDemo page
  // for features that need a Google sign-in.
  const realPage = (page) => ({ page, kind: "page" });
  const sample = (page) => ({ page, kind: "sample" });

  const tourSteps = [
    {
      id: "welcome",
      title: translate("Welcome to QubuR"),
      body: translate(
        "Find graves, get funeral help and stay connected with your mosque, all in one app. Here is a quick look around.",
      ),
    },
    {
      id: "emergency",
      target: "emergency",
      title: translate("Permohonan Pengurusan Jenazah"),
      body: translate(
        "When a family member passes away, submit an urgent funeral management request here.",
      ),
    },
    {
      id: "quick-actions",
      target: "quick-actions",
      title: translate("Quick Actions"),
      body: translate(
        "Request tahlil, book grave services, register as a Kariah member, check the status of your requests and more.",
      ),
    },
    {
      id: "tahlil",
      target: "qa-SearchTahlil",
      demo: realPage("SearchTahlil"),
      title: translate("Request Tahlil"),
      body: translate("Ask a tahfiz centre to hold a tahlil for your late family member."),
    },
    {
      id: "grave-service",
      target: "qa-GraveService",
      demo: realPage("GraveService"),
      title: translate("Grave Service"),
      body: translate("Find organisations that offer grave services at a cemetery."),
    },
    {
      id: "favorites",
      target: "qa-Favorites",
      demo: realPage("Favorites"),
      title: translate("Favorites"),
      body: translate("Quickly reopen the graves, mosques and tahfiz centres you saved."),
    },
    {
      id: "suggestion",
      target: "qa-SubmitSuggestion",
      demo: sample("SubmitSuggestion"),
      title: translate("Suggestion"),
      body: translate(
        "Spotted a wrong name or grave record? Send a correction to the admin.",
      ),
    },
    {
      id: "map",
      target: "qa-MapView",
      demo: realPage("MapView"),
      title: translate("Map"),
      body: translate("See mosques, graves and tahfiz centres around you on a map."),
    },
    {
      id: "family",
      target: "qa-FamilyTree",
      demo: sample("FamilyTree"),
      title: translate("Late Family Members"),
      body: translate(
        "Save your late family members and find their graves quickly. This needs a Google sign-in.",
      ),
    },
    {
      id: "status",
      target: "qa-StatusCheck",
      demo: realPage("StatusCheck"),
      title: translate("Status Check"),
      body: translate("Check the status of your tahlil, grave service or funeral requests."),
    },
    {
      id: "guidance",
      target: "guidance",
      title: translate("Guidance"),
      body: translate(
        "Surah, doa and tahlil, plus a step-by-step funeral management guide.",
      ),
    },
    {
      id: "places",
      target: "places",
      title: translate("Location & Places"),
      body: translate(
        "Find nearby mosques, tahfiz centres and Islamic heritage sites.",
      ),
    },
    {
      id: "enrolled",
      target: "enrolled-mosques",
      demo: sample("MyKariahMosques"),
      title: translate("Enrolled Mosques"),
      body: translate(
        "See the mosques where you and your family are Kariah members.",
      ),
    },
    // main nav: the bottom bar on phones, DesktopSidebar on wide screens (AppTour uses whichever is shown)
    {
      id: "qubur",
      target: "nav-SearchGrave",
      demo: realPage("SearchGrave"),
      title: translate("QubuR"),
      body: translate("Search for a cemetery and the deceased buried there."),
    },
    {
      id: "scan",
      target: "nav-ScanQR",
      demo: realPage("ScanQR"),
      title: translate("Scan QR"),
      body: translate("Scan the QR code on a grave to see who is buried there."),
    },
    {
      id: "donation",
      target: "nav-DonationPage",
      demo: realPage("DonationPage"),
      title: translate("Donation"),
      body: translate("Donate to a mosque or tahfiz centre."),
    },
    {
      id: "settings",
      target: "nav-SettingsPage",
      title: translate("Settings"),
      body: translate("Change the language, sign in with Google, and replay this tour."),
    },
    {
      id: "finish",
      title: translate("You're all set!"),
      body: googleUser?.id
        ? translate("You can replay this tour any time from Settings.")
        : translate(
            "Sign in with Google to unlock every feature. You can replay this tour any time from Settings.",
          ),
      nextLabel: googleUser?.id ? undefined : translate("Sign in"),
    },
  ].map((step, i, all) =>
    step.demo
      ? {
          ...step,
          // dashboard tiles can be tapped to open the demo; bottom-bar links can't
          // (they would navigate without the tour state), so those use the button
          allowTargetClick: !step.target.startsWith("nav-"),
          action: {
            label: translate("Show me"),
            onClick: () => openDemo(step.demo, all[i + 1]?.id),
          },
        }
      : step,
  );

  // Leave the tour for a demo; coming back to the dashboard resumes it at `resumeStepId`.
  function openDemo(demo, resumeStepId) {
    if (resumeStepId) setTourResumeStep(resumeStepId);
    setTourOpen(false);
    if (demo.kind === "sample") {
      navigate(`${createPageUrl("TourDemo")}?feature=${DEMO_FEATURE_BY_PAGE[demo.page]}`);
    } else {
      startPageTour(demo.page);
      navigate(createPageUrl(demo.page));
    }
  }

  // A tap on a highlighted tile while the tour is open = its "Show me".
  const openDemoFromTile = (page) => {
    const i = tourSteps.findIndex((s) => s.demo?.page === page);
    if (i >= 0) openDemo(tourSteps[i].demo, tourSteps[i + 1]?.id);
  };

  useEffect(() => {
    const handleExitRequest = () => {
      // Android back during the tour skips it instead of asking to exit
      if (tourOpenRef.current) closeTour();
      else setExitConfirmOpen(true);
    };
    window.addEventListener("nativeBackExitRequest", handleExitRequest);
    return () =>
      window.removeEventListener("nativeBackExitRequest", handleExitRequest);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("theme", next);
  };

  return (
    <div className="db">
      <style>{css}</style>

      {(pullY > 0 || refreshing) && (
        <div
          className="fixed left-1/2 z-[9999] -translate-x-1/2 w-9 h-9 bg-white dark:bg-slate-700 rounded-full shadow-lg flex items-center justify-center"
          style={{
            top: refreshing ? 16 : Math.max(pullY - 44, -44),
            transition: refreshing ? "top 0.2s ease" : undefined,
          }}
        >
          {refreshing ? (
            <Loader2
              style={{ width: 18, height: 18, color: "#10b981" }}
              className="animate-spin"
            />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#64748b"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                width: 18,
                height: 18,
                transform: `rotate(${Math.min(pullY / threshold, 1) * 360}deg)`,
              }}
            >
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
              <path d="M8 16H3v5" />
            </svg>
          )}
        </div>
      )}

      <div className="db-hero">
        <div className="db-geo" />
        <div className="db-crescent" />
        <div className="db-orb" />

        <div className="db-toprow">
          <div>
            <div className="db-greeting">{translate("Assalamualaikum")}</div>
            <div className="db-appname">QubuR</div>
            <div className="db-tagline">
              {translate("Funeral Guide & Management")}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, position: "relative", zIndex: 1 }}>
            {!hasStaffSession() && (
              <button
                className="db-moonbtn"
                onClick={() => setTourConfirmOpen(true)}
                aria-label={translate("Page guide")}
                title={translate("Page guide")}
                style={{ color: "#fff", fontSize: 19, fontWeight: 800 }}
              >
                ?
              </button>
            )}
            <button
              className="db-moonbtn"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun style={{ width: 22, height: 22, color: "#fff" }} />
              ) : (
                <MoonStar style={{ width: 22, height: 22, color: "#fff" }} />
              )}
            </button>
          </div>
        </div>

        <div className="db-ayah-banner">
          <div className="db-arabic">{todayDoa.doa}</div>
          {todayDoa.trans && <div className="db-trans">{todayDoa.trans}</div>}
          <span className="db-ref">{todayDoa.source}</span>
        </div>
      </div>

      <div className="db-quick-wrap" data-tour="quick-actions">
        <div className="db-quick-title">{translate("Quick Actions")}</div>
        <div className="db-quick-grid">
          {[
            {
              icon: TahlilIcon,
              iconSize: DETAILED_ICON_SIZE,
              label: translate("Request Tahlil"),
              page: "SearchTahlil",
              g: G.indigo,
            },
            {
              icon: GraveServiceIcon,
              iconSize: DETAILED_ICON_SIZE,
              label: translate("Grave Service"),
              page: "GraveService",
              g: G.forest,
            },
            {
              icon: Star,
              label: translate("Favorites"),
              page: "Favorites",
              g: G.violet,
            },
            {
              icon: KariahRegistrationIcon,
              iconSize: DETAILED_ICON_SIZE,
              label: translate("Kariah Registration"),
              page: "UserKariahRegistration",
              g: G.sunset,
            },
            {
              icon: HelpCircle,
              label: translate("Suggestion"),
              page: "SubmitSuggestion",
              g: G.teal,
              requiresGoogleAuth: true,
            },
            {
              icon: FoldedMapIcon,
              iconSize: DETAILED_ICON_SIZE,
              label: translate("Map"),
              page: "MapView",
              g: G.sapphire,
            },
            {
              icon: FamilyTreeIcon,
              iconSize: DETAILED_ICON_SIZE,
              label: translate("Late Family Members"),
              page: "FamilyTree",
              g: G.ocean,
              requiresGoogleAuth: true,
            },
            {
              icon: BadgeCheck,
              label: translate("Status Check"),
              page: "StatusCheck",
              g: G.crimson,
            },
          ].map(({ icon: Icon, iconSize = 22, label, page, g, requiresGoogleAuth }) =>
            requiresGoogleAuth ? (
              <button
                key={page}
                type="button"
                className="db-qbtn"
                data-tour={`qa-${page}`}
                onClick={() => {
                  if (tourOpen) openDemoFromTile(page);
                  else if (googleUser?.id) navigate(createPageUrl(page));
                  else openSignIn(page);
                }}
              >
                <div className="db-qicon" style={{ background: g }}>
                  <Icon style={{ width: iconSize, height: iconSize, color: "#fff" }} />
                </div>
                <div className="db-qlabel">{label}</div>
              </button>
            ) : (
              <Link
                key={page}
                to={createPageUrl(page)}
                className="db-qbtn"
                data-tour={`qa-${page}`}
                onClick={(e) => {
                  if (!tourOpen) return;
                  e.preventDefault();
                  openDemoFromTile(page);
                }}
              >
                <div className="db-qicon" style={{ background: g }}>
                  <Icon style={{ width: iconSize, height: iconSize, color: "#fff" }} />
                </div>
                <div className="db-qlabel">{label}</div>
              </Link>
            ),
          )}
        </div>
      </div>

      <GoogleSignInDialog
        open={googleAuthGateOpen}
        onOpenChange={setGoogleAuthGateOpen}
        message={
          signInMessage || translate("Please sign in with Google to continue.")
        }
        onLoginSuccess={(user) => {
          setGoogleUser(user);
          // null after the tour: just sign in, stay on the dashboard
          if (nextGoogleLoginPage) navigate(createPageUrl(nextGoogleLoginPage));
        }}
      />

      {tourOpen && (
        <AppTour
          steps={tourSteps}
          startId={getTourResumeStep()}
          onClose={closeTour}
        />
      )}

      {/* "?" in the header: replay the welcome tour from the start */}
      <ConfirmDialog
        open={tourConfirmOpen}
        onOpenChange={setTourConfirmOpen}
        title={translate("Page guide")}
        description={translate("Start a short tour of this page?")}
        confirmText={translate("Start tour")}
        cancelText={translate("Cancel")}
        onConfirm={() => {
          setTourConfirmOpen(false);
          restartTour();
          setTimeout(() => setTourOpen(true), 250);
        }}
        isMobile
      />

      <ConfirmDialog
        open={exitConfirmOpen}
        onOpenChange={setExitConfirmOpen}
        title={translate("Exit App")}
        description={translate("Are you sure you want to exit the app?")}
        confirmText={translate("Exit")}
        onConfirm={() => CapacitorApp.exitApp()}
        showLogo
        isMobile
      />

      {/* Date + emergency cards. Phones: .db-duo has no box (display: contents), so this
          renders exactly as two stacked cards; wide screens lay them out (see the lg/xl CSS). */}
      <div className="db-duo">
        <div className="mx-4 mt-4">
          <Link
            to={createPageUrl("IslamicCalendar")}
            className="flex items-center gap-3 bg-white dark:bg-slate-800 rounded-[22px] border border-slate-100 dark:border-slate-700 shadow-sm p-4 sm:p-5 no-underline"
          >
            {/* Phones: two compact rows (side-by-side halves cut long month names off).
                sm and up (web/tablet): two halves with an icon badge each and a divider, so the
                card fills the width instead of being a thin bar. */}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-0 sm:divide-x sm:divide-slate-100 dark:sm:divide-slate-700">
              <div className="flex items-center gap-3 min-w-0 sm:flex-1 sm:pr-5">
                <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-900/20 items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-sky-500 dark:text-sky-400" />
                </div>
                <div className="min-w-0 flex items-baseline gap-3 sm:block">
                  <span className="min-w-[4.75rem] shrink-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    <Calendar className="sm:hidden w-3.5 h-3.5 text-sky-500 dark:text-sky-400 shrink-0" />
                    {translate("Gregorian")}
                  </span>
                  <span className="block min-w-0 text-sm sm:text-lg sm:mt-0.5 font-bold text-slate-900 dark:text-slate-100 break-words">
                    {todayDate.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 min-w-0 sm:flex-1 sm:pl-5">
                <div className="hidden sm:flex w-11 h-11 rounded-2xl bg-violet-50 dark:bg-violet-900/20 items-center justify-center shrink-0">
                  <Moon className="w-5 h-5 text-violet-500 dark:text-violet-400" />
                </div>
                <div className="min-w-0 flex items-baseline gap-3 sm:block">
                  <span className="min-w-[4.75rem] shrink-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    <Moon className="sm:hidden w-3.5 h-3.5 text-violet-500 dark:text-violet-400 shrink-0" />
                    {translate("Hijri")}
                  </span>
                  <span className="block min-w-0 text-sm sm:text-lg sm:mt-0.5 font-bold text-violet-700 dark:text-violet-300 break-words">
                    {todayHijri.day} {HIJRI_MONTHS[todayHijri.month - 1]}{" "}
                    {todayHijri.year}H
                  </span>
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-slate-300 dark:text-slate-500 shrink-0" />
          </Link>
        </div>

        <div className="mx-4 mt-4">
          <Link
            to={createPageUrl("JenazahEmergencyRequest")}
            data-tour="emergency"
            className="flex items-center gap-3 bg-white dark:bg-slate-800 rounded-[22px] border border-rose-100 dark:border-rose-900/30 shadow-sm p-4 no-underline"
          >
            <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center shrink-0">
              <FuneralRequestIcon className="w-7 h-7 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {translate("Permohonan Pengurusan Jenazah")}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {translate("Submit an urgent funeral management request")}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
          </Link>
        </div>
      </div>

      <div className="db-body">
        <div className="db-sec" data-tour="guidance">
          <div className="db-ns-head">
            <div className="db-ns-dot" style={{ background: "#14a07a" }} />
            <div className="db-ns-label">{translate("Guidance")}</div>
          </div>

          <Link
            to={createPageUrl("SurahPage")}
            className="db-feat-card"
            style={{ background: G.forest }}
          >
            <div className="db-feat-shine" />
            <BookOpen
              className="db-feat-bg-icon"
              style={{ width: 110, height: 110 }}
            />
            <div>
              <div
                className="db-feat-eyebrow db-shimmer-badge"
                style={{
                  display: "inline-block",
                  padding: "2px 10px",
                  borderRadius: 10,
                  marginBottom: 6,
                }}
              >
                {translate("Complete Collection")}
              </div>
              <div className="db-feat-title">
                {translate("Surah, Doa & Tahlil")}
              </div>
              <div className="db-feat-sub">
                {translate("Daily recitations, tahlil & prayer guide")}
              </div>
            </div>
            <div className="db-feat-cta">
              {translate("Open now")}{" "}
              <ChevronRight style={{ width: 12, height: 12 }} />
            </div>
          </Link>

          <Link to={createPageUrl("BurialGuidance")} className="db-row-card">
            <div className="db-row-accent" style={{ background: "#e74c3c" }} />
            <div className="db-row-icon" style={{ background: "#fff0f0" }}>
              <FuneralGuideIcon
                style={{
                  width: DETAILED_ROW_ICON_SIZE,
                  height: DETAILED_ROW_ICON_SIZE,
                  color: "#c0392b",
                }}
              />
            </div>
            <div className="db-row-info">
              <div
                className="db-row-badge"
                style={{ background: "#fee2e2", color: "#c0392b" }}
              >
                {translate("Immediate Guide")}
              </div>
              <div className="db-row-title">
                {translate("Funeral Management Guide")}
              </div>
              <div className="db-row-sub">
                {translate("Procedure & complete guide")}
              </div>
            </div>
            <ChevronRight
              className="db-row-arrow"
              style={{ width: 16, height: 16 }}
            />
          </Link>
        </div>

        <div className="db-sec" data-tour="places">
          <div className="db-ns-head">
            <div className="db-ns-dot" style={{ background: "#c97000" }} />
            <div className="db-ns-label">{translate("Location & Places")}</div>
          </div>

          {[
            {
              icon: MosqueIcon,
              iconSize: DETAILED_ROW_ICON_SIZE,
              name: translate("Search Mosque"),
              desc: translate("Nearby mosque & surau"),
              page: "SearchMosque",
              iconColor: "#14a07a",
              iconBg: "#e8faf5",
              accent: "#14a07a",
            },
            {
              icon: TahfizIcon,
              iconSize: DETAILED_ROW_ICON_SIZE,
              name: translate("Search Tahfiz"),
              desc: translate("Nearby tahfiz centers"),
              page: "SearchTahfiz",
              iconColor: "#5e2ced",
              iconBg: "#f3ecfd",
              accent: "#5e2ced",
            },
            {
              icon: HeritageHouseIcon,
              iconSize: DETAILED_ROW_ICON_SIZE,
              name: translate("Heritage Site"),
              desc: translate("Islamic heritage & history sites"),
              page: "SearchHeritage",
              iconColor: "#c97000",
              iconBg: "#fef7e6",
              accent: "#c97000",
            },
            // with enrolled mosques the membership cards below replace this
            // card; otherwise it is the sign-in gate / empty-state entry
            ...(enrolledMosques.length
              ? []
              : [
                  {
                    icon: KariahRegistrationIcon,
                    iconSize: DETAILED_ROW_ICON_SIZE,
                    name: translate("Enrolled Mosques"),
                    desc: translate("Mosques where you are a Kariah member"),
                    page: "MyKariahMosques",
                    iconColor: "#0d7a58",
                    iconBg: "#e7f6ef",
                    accent: "#0d7a58",
                    requiresGoogleAuth: true,
                  },
                ]),
          ].map(
            ({
              icon: Icon,
              iconSize = 20,
              name,
              desc,
              page,
              iconColor,
              iconBg,
              accent,
              requiresGoogleAuth,
            }) => {
              const content = (
                <>
                  <div className="db-row-accent" style={{ background: accent }} />
                  <div className="db-row-icon" style={{ background: iconBg }}>
                    <Icon style={{ width: iconSize, height: iconSize, color: iconColor }} />
                  </div>
                  <div className="db-row-info">
                    <div className="db-row-title">{name}</div>
                    <div className="db-row-sub">{desc}</div>
                  </div>
                  <ChevronRight
                    className="db-row-arrow"
                    style={{ width: 16, height: 16 }}
                  />
                </>
              );
              const tourTarget =
                page === "MyKariahMosques" ? "enrolled-mosques" : undefined;
              // same Google gate as the Quick Actions above; during the tour
              // the gated row opens its demo instead
              return requiresGoogleAuth && (tourOpen || !googleUser?.id) ? (
                <button
                  key={page}
                  type="button"
                  className="db-row-card w-full text-left"
                  data-tour={tourTarget}
                  onClick={() => {
                    if (tourOpen) openDemoFromTile(page);
                    else openSignIn(page);
                  }}
                >
                  {content}
                </button>
              ) : (
                <Link
                  key={page}
                  to={createPageUrl(page)}
                  className="db-row-card"
                  data-tour={tourTarget}
                >
                  {content}
                </Link>
              );
            },
          )}
        </div>

        {enrolledMosques.length > 0 && (
          <div className="db-sec">
            <div className="db-ns-head">
              <div className="db-ns-dot" style={{ background: "#0d7a58" }} />
              <div className="db-ns-label">{translate("My Kariah Members")}</div>
            </div>

            <div
              className={`db-mem-scroll ${enrolledMosques.length > 1 ? "is-multi" : ""}`}
            >
              {enrolledMosques.map((g) => (
                <div key={g.mosque.id} className="db-mem-card">
                  <Link
                    to={`${createPageUrl("MosqueDetailsPage")}?id=${g.mosque.id}`}
                    className="db-mem-banner"
                  >
                    <Landmark
                      style={{ width: 36, height: 36, color: "rgba(255,255,255,0.25)" }}
                    />
                    {g.mosque.photourl && (
                      <img
                        src={resolveFileUrl(g.mosque.photourl, "bucket-mosque")}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    )}
                    <div className="db-mem-shade" />
                    <div className="db-mem-name">{g.mosque.name}</div>
                  </Link>
                  {g.members.map((m) => {
                    const statusKey = kariahStatusOf(m);
                    const status = KARIAH_STATUS_COLORS[statusKey];
                    return (
                      <Link
                        key={m.id}
                        to={createPageUrl("MyKariahMosques")}
                        className="db-mem-body"
                      >
                        <div className="db-mem-avatar">
                          <KariahRegistrationIcon style={{ width: 24, height: 24, color: "#0d7a58" }} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="db-mem-label">
                            {m.isMain
                              ? translate("Kariah Member")
                              : translate(FAMILY_RELATION_LABEL_KEYS[m.relationship] ?? "Other")}
                          </div>
                          <div className="db-mem-who">{m.fullname}</div>
                          <div className="db-mem-meta">
                            {g.mosque.state && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                                <MapPin style={{ width: 11, height: 11 }} />
                                {g.mosque.state}
                              </span>
                            )}
                            <span>
                              {translate("Registered")}{" "}
                              {new Date(m.createdat).toLocaleDateString("ms-MY")}
                            </span>
                          </div>
                        </div>
                        <span
                          className="db-mem-pill"
                          style={{ background: status.bg, color: status.color }}
                        >
                          {kariahStatusLabel(statusKey)}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* <DraggableFloatingButton /> */}
    </div>
  );
}
