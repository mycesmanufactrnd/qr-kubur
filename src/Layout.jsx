// @ts-nocheck
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils/index";
import {
  PermissionsProvider,
  useCrudPermissions,
  usePermissions,
} from "@/components/PermissionsContext";
import {
  Home,
  Search,
  Settings,
  Menu,
  X,
  LogOut,
  QrCode,
  ChevronDown,
  Shield,
  User,
  UserX,
  Heart,
  FileText,
  ScrollText,
  ClipboardList,
  Building2,
  FileSignature,
  Users,
  Church,
  UserCheck,
  Landmark,
  LayoutDashboard,
  CreditCard,
  Building,
  BarChart3,
  Package,
  Boxes,
  TrendingUp,
  TrendingDown,
  History,
  ClipboardCheck,
  FileBarChart2,
  Map,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { translate } from "@/utils/translations";
import {
  handleLogout,
  removeImpersonation,
  useAdminAccess,
} from "@/utils/auth";
import PageLoadingComponent from "@/components/PageLoadingComponent.jsx";
import DesktopSidebar from "@/components/layout/DesktopSidebar";
import { useIsParentOrganisation } from "@/mutations/useDashboardMutations";

// Admin dashboards that don't follow the "Manage*" naming convention.
const ADMIN_ONLY_PAGE_NAMES = new Set([
  "AdminDashboard",
  "ParentAdminDashboard",
  "SuperadminDashboard",
  "TahfizDashboard",
  "ImpersonateUser",
  "FinancialReports",
  "InventoryDashboard",
]);

// Staff tools that the check above doesn't catch (phones show them with the bottom bar).
// On wide screens they keep the green top header instead of the user sidebar.
const STAFF_TOOL_PAGE_NAMES = new Set([
  "StatisticDashboard",
  "JenazahCaseDashboard",
  "DetailJenazah",
  "QRCodeQuickAccess",
  "BillplzConfigPage",
  "ViewLogs",
  "IconLibrary",
  "Ollama",
  "AdminOrganisationManual",
  "AdminTahfizManual",
]);

export default function Layout({ children, currentPageName }) {
  return (
    <PermissionsProvider>
      <LayoutContent children={children} currentPageName={currentPageName} />
    </PermissionsProvider>
  );
}

function LayoutContent({ children, currentPageName }) {
  const {
    currentUser,
    loadingUser,
    hasAdminAccess,
    isSuperAdmin,
    isAdmin,
    isTahfizAdmin,
    isEmployee,
    isOrgGraveService,
    isOrgCanManageMosque,
    isOrgCanManageGrave,
  } = useAdminAccess();

  const { isParentOrganisation } = useIsParentOrganisation(
    (isAdmin || isEmployee) && !isSuperAdmin && !!currentUser?.organisation?.id,
  );

  const { clearPermissions } = usePermissions();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState("false");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    const isImpersonating = sessionStorage.getItem("isImpersonating");

    setIsImpersonating(isImpersonating);

    applyTheme(savedTheme);
  }, []);

  const applyTheme = (theme) => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  };

  const { loading: inventoryPermissionsLoading, canView: canViewInventory } =
    useCrudPermissions("inventory");

  useEffect(() => {
    if (loadingUser) return;

    if (isTahfizAdmin && currentPageName === "AppUserLogin") {
      window.location.href = createPageUrl("TahfizDashboard");
    }

    if ((isAdmin || isEmployee) && currentPageName === "AppUserLogin") {
      window.location.href = createPageUrl("AdminDashboard");
    }

    if (isSuperAdmin && currentPageName === "AppUserLogin") {
      window.location.href = createPageUrl("SuperadminDashboard");
    }
  }, [isAdmin, currentPageName, currentUser, loadingUser]);

  const isUserDashboard = currentPageName === "UserDashboard";

  // Admin and citizen sessions now persist independently (an admin can
  // browse the citizen side without losing their admin session), so "is
  // there an admin session" alone no longer decides which chrome to show —
  // it has to be "is the CURRENT page an admin page." Every admin-only page
  // in this app is named "Manage*" or one of these few dashboard names.
  const isAdminOnlyPage = (pageName) =>
    ADMIN_ONLY_PAGE_NAMES.has(pageName) || pageName?.startsWith("Manage");
  const isAdminArea = isAdmin && isAdminOnlyPage(currentPageName);

  // Wide screens (lg = 1024px+) only: user pages get DesktopSidebar instead of the phone bottom
  // bar; admin pages and staff tools keep the green top header. Decided by page name alone (not
  // by role), so an admin's tools look the same whoever opens them. Below 1024px nothing here applies.
  const showSidebar =
    !isAdminOnlyPage(currentPageName) &&
    !STAFF_TOOL_PAGE_NAMES.has(currentPageName) &&
    !currentPageName?.startsWith("Inventory");

  // lg+ spacing of <main>. Beside the sidebar: the dashboard runs edge to edge (it centres its own
  // content), other user pages get roomier padding. Admin pages keep their old spacing.
  const mainDesktopClass = showSidebar
    ? isUserDashboard
      ? "lg:max-w-none lg:pb-0"
      : "lg:px-8 lg:pt-8 lg:pb-10"
    : isUserDashboard
      ? ""
      : "lg:pt-6 lg:pb-6";

  const onLogoutClick = () => {
    handleLogout(clearPermissions);
  };

  const adminNavItems = [
    ...(isParentOrganisation
      ? [
          {
            name: translate("Management Overview"),
            icon: Map,
            page: "ParentAdminDashboard",
          },
        ]
      : []),
    {
      name: translate("Admin Dashboard"),
      icon: LayoutDashboard,
      page: "AdminDashboard",
    },
    {
      name: translate("Manage Users"),
      icon: Users,
      page: "ManageUsers",
    },
    {
      name: translate("Manage Organisations"),
      icon: Building,
      page: "ManageOrganisations",
    },
    ...(isOrgCanManageGrave
      ? [
          {
            name: translate("Manage Graves"),
            icon: Landmark,
            page: "ManageGraves",
          },
          {
            name: translate("Manage Deceased"),
            icon: UserCheck,
            page: "ManageDeadPersons",
          },
        ]
      : []),
    ...(isOrgCanManageMosque && canViewInventory
      ? [
          {
            name: translate("Manage Inventory"),
            icon: BarChart3,
            page: "InventoryDashboard",
          },
        ]
      : []),
    ...(isOrgCanManageMosque
      ? [
          {
            name: translate("Manage Mosque"),
            icon: Building2,
            page: "ManageMosques",
          },
          {
            name: translate("Manage Death Charity"),
            icon: Heart,
            page: "ManageDeathCharity",
          },
          {
            name: translate("Manage Death Charity Members"),
            icon: Users,
            page: "ManageDeathCharityMember",
          },
        ]
      : []),
    ...(isOrgGraveService
      ? [
          {
            name: translate("Manage Quotations"),
            icon: FileSignature,
            page: "ManageQuotations",
          },
        ]
      : []),
    ...(isTahfizAdmin
      ? [
          {
            name: translate("Manage Tahfiz Center"),
            icon: Building2,
            page: "ManageTahfizCenters",
          },
          {
            name: translate("Manage Tahlil Requests"),
            icon: ClipboardList,
            page: "ManageTahlilRequests",
          },
        ]
      : []),
    ...(isOrgCanManageMosque
      ? [
          {
            name: translate("Manage Activity Posts"),
            icon: ScrollText,
            page: "ManageActivityPosts",
          },
        ]
      : []),
    {
      name: translate("Payment Config"),
      icon: CreditCard,
      page: "ManagePaymentConfig",
    },
    {
      name: translate("Settings"),
      icon: Settings,
      page: "SettingsPage",
    },
  ];

  const superAdminNavItems = [
    {
      name: translate("Super Admin"),
      icon: Shield,
      page: "SuperadminDashboard",
    },
    {
      name: translate("Impersonate User"),
      icon: UserX,
      page: "ImpersonateUser",
    },
    ...adminNavItems,
  ];

  if (loadingUser) {
    return <PageLoadingComponent />;
  }

  function getMainPage() {
    if (isSuperAdmin) return "SuperadminDashboard";
    if (isTahfizAdmin) return "TahfizDashboard";
    if ((isAdmin || isEmployee) && isParentOrganisation)
      return "ParentAdminDashboard";
    if (isAdmin || isEmployee) return "AdminDashboard";
    return "AppUserLogin";
  }

  const bottomNavItems = [
    { name: translate("Main"), icon: Home, page: "UserDashboard" },
    { name: translate("QubuR"), icon: Search, page: "SearchGrave" },
    { name: translate("Scan QR"), icon: QrCode, page: "ScanQR" },
    { name: translate("Donation"), icon: Heart, page: "DonationPage" },
    { name: translate("Settings"), icon: Settings, page: "SettingsPage" },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 ${showSidebar ? "lg:pl-64" : ""}`}
    >
      {/* Mobile Header - Admin Only */}
      {isAdminArea && (
        <header className="lg:hidden sticky top-0 z-50 bg-emerald-900 dark:bg-gray-900/80 backdrop-blur-xl border-b">
          <div className="flex items-center justify-between h-14 px-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-white dark:text-gray-300"
            >
              <Menu className="w-6 h-6" />
            </Button>

            <Link
              to={createPageUrl(getMainPage())}
              className="flex items-center gap-2"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center hover:scale-105 transition overflow-hidden">
                <img
                  src="/Logo.jpg"
                  alt="Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h1 className="text-sm font-bold bg-white bg-clip-text text-transparent">
                  QubuR
                </h1>
              </div>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-sm font-medium">
                    {currentUser?.fullname?.[0] ||
                      currentUser?.email?.[0]?.toUpperCase()}
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-3 py-2 border-b">
                  <p className="text-sm font-medium">
                    {currentUser?.fullname || translate("User")}
                  </p>
                  <p className="text-xs text-gray-500">{currentUser?.email}</p>
                  <p className="text-xs text-emerald-600 capitalize">
                    {currentUser?.role}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to={createPageUrl("UserDashboard")}>
                    <Home className="w-4 h-4 mr-2" />
                    {translate("Switch to User Dashboard")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onLogoutClick}
                  className="text-red-600"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {translate("Log Out")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )}

      {/* Mobile Drawer - Admin Only */}
      {isAdminArea && (
        <>
          {isMenuOpen && (
            <div
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setIsMenuOpen(false)}
            />
          )}

          <div
            className={`fixed top-0 left-0 h-full w-64 bg-white dark:bg-gray-800 shadow-2xl z-50 transform transition-transform duration-300 lg:hidden ${
              isMenuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
              <h2 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {translate("Menu")}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMenuOpen(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <nav className="p-4 space-y-1">
              {adminNavItems.map((item) => (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-sm ${
                    currentPageName === item.page
                      ? "bg-emerald-100 text-emerald-700"
                      : "text-gray-600 hover:bg-gray-100 dark:text-white"
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.name}</span>
                </Link>
              ))}

              {isSuperAdmin && (
                <>
                  <div className="border-t my-2" />
                  {superAdminNavItems.map((item) => (
                    <Link
                      key={item.page}
                      to={createPageUrl(item.page)}
                      onClick={() => setIsMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                        currentPageName === item.page
                          ? "bg-emerald-100 text-emerald-700"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  ))}
                </>
              )}
            </nav>
          </div>
        </>
      )}

      {/* Header - Desktop Only, admin pages and staff tools (user pages get DesktopSidebar) */}
      <header
        className={`hidden ${showSidebar ? "" : "lg:block"} sticky top-0 z-50 bg-emerald-900 dark:bg-gray-900/80 border-b border-emerald-100 dark:border-gray-700 shadow-sm`}
      >
        <div className="mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <Link
              to={createPageUrl(getMainPage())}
              className="flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden">
                <img
                  src="/Logo.jpg"
                  alt="Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h1 className="text-lg font-bold bg-white bg-clip-text text-transparent">
                  QubuR
                </h1>
                <p className="text-xs text-white">
                  {translate("Grave Management System")}
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-3">
              {currentUser ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex items-center gap-2 hover:bg-white/10 "
                    >
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-sm font-medium">
                        {currentUser.fullname?.[0] ||
                          currentUser.email?.[0]?.toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-white">
                        {currentUser.fullname ||
                          currentUser.email?.split("@")[0]}
                      </span>
                      <ChevronDown className="w-4 h-4 text-white" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-3 py-2 border-b">
                      <p className="text-sm font-medium">
                        {currentUser.fullname || translate("User")}
                      </p>
                      <p className="text-xs text-gray-500">
                        {currentUser.email}
                      </p>
                      <p className="text-xs text-emerald-600 capitalize">
                        {currentUser.role}
                      </p>
                    </div>

                    {isAdmin && (
                      <>
                        {adminNavItems.map((item) => (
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
                        onClick={removeImpersonation}
                        className="text-red-600"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        {translate("Leave Impersonating")}
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={onLogoutClick}
                        className="text-red-600"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        {translate("Log Out")}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link to={createPageUrl("AppUserLogin")}>
                  <Button className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white">
                    {translate("Log In")}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {showSidebar && (
        <DesktopSidebar
          currentPageName={currentPageName}
          primaryItems={bottomNavItems}
          currentUser={currentUser}
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
          adminNavItems={adminNavItems}
          superAdminNavItems={superAdminNavItems}
          isImpersonating={isImpersonating}
          onLogout={onLogoutClick}
          onLeaveImpersonation={removeImpersonation}
        />
      )}

      <main
        className={`flex-1 max-w-7xl mx-auto w-full
          ${isUserDashboard ? "pb-10" : "px-3 sm:px-6 py-3 pb-20"}
          ${mainDesktopClass}
        `}
      >
        {children}
      </main>

      {/* Bottom Navigation Bar - Mobile Only */}
      {!isAdminArea && (
        <nav
          data-tour="bottom-nav"
          className="fixed bottom-0 left-0 right-0 z-[1000] bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 shadow-2xl lg:hidden"
        >
          <div className="flex items-center justify-around py-1">
            {bottomNavItems.map((item) => {
              const isActive = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  data-tour={`nav-${item.page}`}
                  className={`flex flex-col items-center justify-center flex-1 py-2 px-1 rounded-xl transition-all duration-200 ${
                    isActive
                      ? "text-emerald-600"
                      : "text-gray-500 active:bg-gray-100"
                  }`}
                >
                  <div
                    className={`relative ${isActive ? "scale-110" : ""} transition-transform`}
                  >
                    <item.icon
                      className={`w-6 h-6 ${isActive ? "stroke-[2.5]" : "stroke-[2]"}`}
                    />
                    {isActive && (
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-emerald-600" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] mt-1 font-medium ${isActive ? "text-emerald-600" : "text-gray-600"}`}
                  >
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* Footer - Desktop Only */}
      <footer className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 mt-auto hidden lg:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center">
                <img
                  src="/Logo.jpg"
                  alt="Logo"
                  className="w-5 h-5 object-cover"
                />
              </div>
              <span className="text-sm text-gray-600">
                © {new Date().getFullYear()}{" "}
                {translate("QubuR. All Rights Reserved.")}
              </span>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <Link
                to={createPageUrl("UserDashboard")}
                className="hover:text-emerald-600 transition-colors"
              >
                {translate("Main")}
              </Link>
              <Link
                to={createPageUrl("SurahPage")}
                className="hover:text-emerald-600 transition-colors"
              >
                {translate("Surah & Prayer")}
              </Link>
              <Link
                to={createPageUrl("DonationPage")}
                className="hover:text-emerald-600 transition-colors"
              >
                {translate("Donate")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
