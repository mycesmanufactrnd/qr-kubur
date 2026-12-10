// @ts-nocheck
// Left navigation for wide screens (lg = 1024px and up: desktop browsers, tablets held sideways).
// Phones and upright tablets keep Layout's bottom bar; this replaces that bar (and the old green
// top header) on user pages. The top group is Layout's own bottomNavItems, so the two navs can't
// drift apart; it carries the same data-tour ids, and AppTour picks whichever copy is visible.
// Settings sits at the foot, next to the account / Admin Login control, as desktop apps do.
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  BookOpen,
  CalendarDays,
  ChevronsUpDown,
  LogOut,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createPageUrl } from "@/utils";
import { translate } from "@/utils/translations";
import TahlilIcon from "@/components/icons/TahlilIcon";
import GraveServiceIcon from "@/components/icons/GraveServiceIcon";
import FoldedMapIcon from "@/components/icons/FoldedMapIcon";
import FuneralGuideIcon from "@/components/icons/FuneralGuideIcon";
import FuneralRequestIcon from "@/components/icons/FuneralRequestIcon";
import MosqueIcon from "@/components/icons/MosqueIcon";
import TahfizIcon from "@/components/icons/TahfizIcon";
import HeritageHouseIcon from "@/components/icons/HeritageHouseIcon";

const itemClass = (active) =>
  `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
    active
      ? "bg-white/15 text-white font-semibold shadow-sm"
      : "text-emerald-50/75 hover:bg-white/10 hover:text-white"
  }`;

export default function DesktopSidebar({
  currentPageName,
  primaryItems,
  currentUser,
  isAdmin,
  isSuperAdmin,
  adminNavItems,
  superAdminNavItems,
  isImpersonating,
  onLogout,
  onLeaveImpersonation,
}) {
  // The dashboard's sections, so every feature is one click away from any page. Google-gated
  // features (family members, suggestions, enrolled mosques) stay on the dashboard, which owns
  // their sign-in prompt.
  const groups = [
    {
      label: translate("Quick Actions"),
      items: [
        { name: translate("Request Tahlil"), icon: TahlilIcon, page: "SearchTahlil" },
        { name: translate("Grave Service"), icon: GraveServiceIcon, page: "GraveService" },
        { name: translate("Map"), icon: FoldedMapIcon, page: "MapView" },
        { name: translate("Status Check"), icon: BadgeCheck, page: "StatusCheck" },
        { name: translate("Favorites"), icon: Star, page: "Favorites" },
      ],
    },
    {
      label: translate("Guidance"),
      items: [
        { name: translate("Surah, Doa & Tahlil"), icon: BookOpen, page: "SurahPage" },
        { name: translate("Funeral Management Guide"), icon: FuneralGuideIcon, page: "BurialGuidance" },
        { name: translate("Islamic Calendar"), icon: CalendarDays, page: "IslamicCalendar" },
      ],
    },
    {
      label: translate("Location & Places"),
      items: [
        { name: translate("Search Mosque"), icon: MosqueIcon, page: "SearchMosque" },
        { name: translate("Search Tahfiz"), icon: TahfizIcon, page: "SearchTahfiz" },
        { name: translate("Heritage Site"), icon: HeritageHouseIcon, page: "SearchHeritage" },
      ],
    },
  ];

  const SETTINGS_PAGE = "SettingsPage";
  const topItems = primaryItems.filter((item) => item.page !== SETTINGS_PAGE);
  const settingsItem = primaryItems.find((item) => item.page === SETTINGS_PAGE);

  const initial =
    currentUser?.fullname?.[0] || currentUser?.email?.[0]?.toUpperCase();

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-64 flex-col bg-gradient-to-b from-emerald-900 to-emerald-950 dark:from-gray-900 dark:to-gray-950 text-white border-r border-emerald-950/40 dark:border-gray-800">
      <Link
        to={createPageUrl("UserDashboard")}
        className="flex items-center gap-3 px-5 h-16 shrink-0 border-b border-white/10 hover:bg-white/5 transition-colors"
      >
        <img
          src="/Logo.jpg"
          alt="Logo"
          className="w-10 h-10 rounded-xl object-cover"
        />
        <div className="min-w-0">
          <div className="text-lg font-bold leading-tight">QubuR</div>
          <div className="text-xs text-emerald-100/70 truncate">
            {translate("Grave Management System")}
          </div>
        </div>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent]">
        <div className="space-y-1">
          {topItems.map((item) => {
            const active = currentPageName === item.page;
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                data-tour={`nav-${item.page}`}
                aria-current={active ? "page" : undefined}
                className={`${itemClass(active)} py-2.5 text-[15px]`}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.name}</span>
              </Link>
            );
          })}
        </div>

        <Link
          to={createPageUrl("JenazahEmergencyRequest")}
          aria-current={currentPageName === "JenazahEmergencyRequest" ? "page" : undefined}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 bg-rose-500/15 ring-1 ring-rose-300/30 text-rose-50 hover:bg-rose-500/25 transition-colors"
        >
          <FuneralRequestIcon className="w-5 h-5 shrink-0 text-rose-300" />
          <span className="text-sm font-semibold leading-snug">
            {translate("Permohonan Pengurusan Jenazah")}
          </span>
        </Link>

        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-200/50">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = currentPageName === item.page;
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    aria-current={active ? "page" : undefined}
                    className={itemClass(active)}
                  >
                    <item.icon className="w-[18px] h-[18px] shrink-0 opacity-90" />
                    <span className="min-w-0 leading-snug">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 p-3 border-t border-white/10 space-y-2">
        {settingsItem && (
          <Link
            to={createPageUrl(settingsItem.page)}
            data-tour={`nav-${settingsItem.page}`}
            aria-current={currentPageName === settingsItem.page ? "page" : undefined}
            className={`${itemClass(currentPageName === settingsItem.page)} py-2.5 text-[15px]`}
          >
            <settingsItem.icon className="w-5 h-5 shrink-0" />
            <span className="truncate">{settingsItem.name}</span>
          </Link>
        )}
        {currentUser ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="w-full flex items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-white/10 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-sm font-medium shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">
                    {currentUser.fullname || currentUser.email?.split("@")[0]}
                  </div>
                  <div className="text-xs text-emerald-200/70 capitalize truncate">
                    {currentUser.role}
                  </div>
                </div>
                <ChevronsUpDown className="w-4 h-4 text-emerald-100/60 shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-60 max-h-[70vh] overflow-y-auto">
              <div className="px-3 py-2 border-b">
                <p className="text-sm font-medium">
                  {currentUser.fullname || translate("User")}
                </p>
                <p className="text-xs text-gray-500">{currentUser.email}</p>
                <p className="text-xs text-emerald-600 capitalize">
                  {currentUser.role}
                </p>
              </div>

              {isAdmin &&
                adminNavItems.map((item) => (
                  <DropdownMenuItem key={item.page} asChild>
                    <Link
                      to={createPageUrl(item.page)}
                      className="flex items-center gap-2"
                    >
                      <item.icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  </DropdownMenuItem>
                ))}

              {isSuperAdmin && (
                <>
                  <DropdownMenuSeparator />
                  {superAdminNavItems.map((item) => (
                    <DropdownMenuItem key={item.page} asChild>
                      <Link
                        to={createPageUrl(item.page)}
                        className="flex items-center gap-2"
                      >
                        <item.icon className="w-4 h-4" />
                        {item.name}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </>
              )}

              <DropdownMenuSeparator />
              {isImpersonating === "true" ? (
                <DropdownMenuItem
                  onClick={onLeaveImpersonation}
                  className="text-red-600"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {translate("Leave Impersonating")}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={onLogout} className="text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  {translate("Log Out")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link
            to={createPageUrl("AppUserLogin")}
            className="flex items-center justify-center gap-2 w-full rounded-xl px-4 py-2.5 text-sm font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-sm transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            {translate("Admin Login")}
          </Link>
        )}
      </div>
    </aside>
  );
}
