import { createPageUrl } from "./index";
import { useCallback, useEffect, useRef, useState } from "react";
import { trpc, trpcClient } from "./trpc";
import { STATES_MY } from "./enums";
import { useNavigate } from "react-router-dom";
import { captureError } from "./helpers";
import { enableBiometricLogin } from "./biometricAuth";
import { ipAddressQueryOptions } from "./queryOptions";
import { Capacitor } from "@capacitor/core";
import { translate } from "./translations";

const GOOGLE_AUTH_KEY = "googleAuth";
const GOOGLE_SIGNED_OUT_KEY = "googleSignedOut";
// Updated token storage strategy - tokens now in httpOnly cookies by default
// These keys kept for backward compatibility and fallback
const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";

/**
 * Primary auth is via httpOnly cookies (automatic)
 * This is backup for scenarios where cookies aren't available
 */
const storeTokensFallback = (accessToken: string, refreshToken: string) => {
  // Only store in sessionStorage as fallback, never expose in localStorage
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
};

const clearTokensFallback = () => {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
};

const getStoredTokensFallback = () => {
  return {
    accessToken: sessionStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: sessionStorage.getItem(REFRESH_TOKEN_KEY),
  };
};

export function getStoredGoogleUser(): any | null {
  try {
    const raw =
      localStorage.getItem(GOOGLE_AUTH_KEY) ??
      sessionStorage.getItem(GOOGLE_AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Fresh Firebase ID token for the Google user signed in to the app, or null.
 * Lets the backend verify who is signed in (verifyFirebaseIdToken) — e.g. to
 * link a kariah registration — since loginGoogle issues no token of its own.
 * Returns null when the app is signed out of Google even if a Firebase session
 * lingers (app sign-out only clears the stored user), and never throws.
 */
export async function getGoogleIdToken(): Promise<string | null> {
  if (!getStoredGoogleUser()) return null;
  try {
    // same native check as the sign-in flow (Mobile/SettingsPage)
    const isNative =
      Capacitor.isNativePlatform() || /wv/i.test(navigator.userAgent);
    if (isNative) {
      const plugin = (window as any).Capacitor?.Plugins?.FirebaseAuthentication;
      const result = await plugin?.getIdToken();
      return result?.token ?? null;
    }
    const { auth } = await import("@/firebase/firebase");
    await auth.authStateReady(); // currentUser is null until the session is restored
    return (await auth.currentUser?.getIdToken()) ?? null;
  } catch {
    return null;
  }
}

export function setStoredGoogleAuth(user: any, token?: string | null) {
  localStorage.setItem(GOOGLE_AUTH_KEY, JSON.stringify(user));
  sessionStorage.setItem(GOOGLE_AUTH_KEY, JSON.stringify(user));
  localStorage.removeItem(GOOGLE_SIGNED_OUT_KEY);

  if (token) {
    // Keep token in both for backward compatibility; TRPC headers prefer sessionStorage first.
    sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    localStorage.setItem(ACCESS_TOKEN_KEY, token);
  }
}

// Google and admin are independent, persistent sessions on the same device —
// signing out of one must never touch the other's tokens (appUserAuth/
// accessToken/refreshToken belong exclusively to the admin session).
export function clearStoredGoogleAuth() {
  localStorage.removeItem(GOOGLE_AUTH_KEY);
  sessionStorage.removeItem(GOOGLE_AUTH_KEY);
  localStorage.setItem(GOOGLE_SIGNED_OUT_KEY, "1");
}

export function isGoogleSignedOut() {
  return localStorage.getItem(GOOGLE_SIGNED_OUT_KEY) === "1";
}

/**
 * Reads ?return=/some/path off the current URL — used so a push notification
 * that deep-links an unauthenticated admin into a Manage* page (via
 * AppUserLogin's login-wall redirect) lands them back there after logging in,
 * instead of the generic role-based dashboard. Only accepts same-app relative
 * paths (must start with "/", not "//") to rule out an open-redirect via a
 * crafted return value.
 */
export function getSafeReturnUrl(): string | null {
  const target = new URLSearchParams(window.location.search).get("return");
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return null;
  }
  return target;
}

/**
 * Shared by password login and biometric login (which exchanges a stored
 * refresh token via auth.refresh) — same storage + role-redirect logic either way.
 * Throws with a user-facing message on failure so both callers can surface it the same way.
 */
async function getOrganisationHomePage(): Promise<string> {
  try {
    const { isParent } = await trpcClient.dashboard.getParentOrgStatus.query();
    return isParent ? "ParentAdminDashboard" : "AdminDashboard";
  } catch {
    return "AdminDashboard";
  }
}

async function completeAppUserLogin(data: any) {
  storeTokensFallback(data.accessToken, data.refreshToken);

  sessionStorage.removeItem("user_location");
  if (data.clientIp) {
    sessionStorage.setItem("clientIP", data.clientIp);
  }
  sessionStorage.setItem("appUserAuth", JSON.stringify(data));
  if (data.role) {
    localStorage.setItem("appUserAuth", JSON.stringify(data));
  }

  const permissions = await trpcClient.permission.getByUser.query({
    userId: data.id,
  });
  sessionStorage.setItem("permissions", JSON.stringify(permissions));

  const hasAdminRole =
    data.role === "superadmin" ||
    data.role === "admin" ||
    data.role === "employee" ||
    !!data.tahfizcenter ||
    !!data.organisation;

  if (hasAdminRole) {
    const returnUrl = getSafeReturnUrl();
    if (returnUrl) {
      window.location.href = returnUrl;
      return;
    }
  }

  if (data.role === "superadmin") {
    window.location.href = createPageUrl("SuperadminDashboard");
    return;
  }

  // Tahfiz admins go to Tahfiz dashboard; employee/admin roles go to Admin dashboard even without org linkage.
  if (data.tahfizcenter) {
    window.location.href = createPageUrl("TahfizDashboard");
    return;
  }

  if (
    data.role === "admin" ||
    data.role === "employee" ||
    data.organisation
  ) {
    window.location.href = createPageUrl(
      data.organisation ? await getOrganisationHomePage() : "AdminDashboard",
    );
    return;
  }

  // Login succeeded but user isn't configured for admin access.
  sessionStorage.removeItem("appUserAuth");
  localStorage.removeItem("appUserAuth");
  sessionStorage.removeItem("permissions");
  clearTokensFallback();
  throw new Error("Your account is not set up for admin access.");
}

export function handleLoginTRPC() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const enableBiometricRef = useRef(false);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async (data) => {
      try {
        if (enableBiometricRef.current && data.refreshToken) {
          // Best-effort: a declined/failed fingerprint prompt shouldn't block login.
          await enableBiometricLogin(
            data.username ?? "",
            data.refreshToken,
          ).catch(() => {});
        }
        await completeAppUserLogin(data);
      } catch (e: any) {
        captureError(
          "Login failed",
          { action: "login" },
          { message: e?.message },
        );
        console.error(e);
        setError(e?.message || "Login failed");
      } finally {
        setLoading(false);
      }
    },
    onError: (err) => {
      captureError(
        "Login failed",
        { action: "login" },
        { message: err.message },
      );
      console.error(err);
      setError(err.message || "Login failed");
      setLoading(false);
    },
  });

  /**
   * Pass enableBiometric=true (tied to the "Remember me" checkbox on the login
   * page) to also prompt fingerprint/face enrollment for next time, once this
   * password login succeeds.
   */
  const login = (
    username: string,
    password: string,
    enableBiometric?: boolean,
  ) => {
    setError("");
    setLoading(true);
    enableBiometricRef.current = !!enableBiometric;
    loginMutation.mutate({ username, password });
  };

  return { login, loading, error, setError };
}

/**
 * Biometric login: exchanges a refresh token (retrieved from secure device
 * storage after a successful fingerprint/face prompt) for a fresh session,
 * via the same auth.refresh endpoint normal token rotation uses.
 */
export function useBiometricLoginTRPC() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginWithRefreshToken = async (refreshToken: string): Promise<boolean> => {
    setError("");
    setLoading(true);
    try {
      const data = await trpcClient.auth.refresh.mutate({ refreshToken });
      await completeAppUserLogin(data);
      return true;
    } catch (e: any) {
      captureError(
        "Biometric login failed",
        { action: "biometricLogin" },
        { message: e?.message },
      );
      console.error(e);
      setError(e?.message || "Biometric login failed");
      setLoading(false);
      return false;
    }
  };

  return { loginWithRefreshToken, loading, error, setError };
}

/**
 * Token rotation ensures old refresh tokens can't be reused
 * Should be called automatically when access token expires
 */
export async function refreshAccessToken() {
  try {
    const { refreshToken } = getStoredTokensFallback();

    if (!refreshToken) {
      console.warn("No refresh token available");
      return null;
    }

    const response = await trpcClient.auth.refresh.mutate({
      refreshToken,
    });

    if (response) {
      // Update stored tokens with rotated tokens
      storeTokensFallback(response.accessToken, response.refreshToken);
      return response.accessToken;
    }
  } catch (error) {
    console.error("Token refresh failed:", error);
    handleLogout();
    return null;
  }
}

export async function handleLogout(clearPermissions?: () => void) {
  clearPermissions?.();

  try {
    await trpcClient.auth.logout.mutate();
  } catch (error) {
    console.error("Logout error:", error);
  }

  sessionStorage.removeItem("appUserAuth");
  localStorage.removeItem("appUserAuth");
  sessionStorage.removeItem("superAdminAuth");
  sessionStorage.removeItem("isImpersonating");
  clearTokensFallback();
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem("permissions");
  window.location.href = createPageUrl("AppUserLogin");
}

export function removeImpersonation() {
  const superAdminAuth = sessionStorage.getItem("superAdminAuth");
  if (!superAdminAuth) {
    handleLogout();
    return;
  }

  sessionStorage.setItem("appUserAuth", superAdminAuth);
  localStorage.setItem("appUserAuth", superAdminAuth);
  sessionStorage.removeItem("superAdminAuth");
  sessionStorage.removeItem("isImpersonating");

  location.href = createPageUrl("ImpersonateUser");
}

export async function impersonateUser(user: any) {
  if (!user || !user.id) return;

  const currentAuth = sessionStorage.getItem("appUserAuth");
  if (!currentAuth) return;

  // Fetch full user record (includes organisation, tahfizcenter, states relations)
  const fullUser = await trpcClient.users.getUserById.query({ id: Number(user.id) });
  if (!fullUser) return;

  // Fetch permissions for the impersonated user — same as normal login
  const permissions = await trpcClient.permission.getByUser.query({ userId: Number(fullUser.id) });

  // Preserve the superadmin session so they can return
  sessionStorage.setItem("superAdminAuth", currentAuth);
  sessionStorage.setItem("isImpersonating", "true");

  // Write the impersonated user exactly as normal login would
  sessionStorage.setItem("appUserAuth", JSON.stringify(fullUser));
  if (fullUser.role) {
    localStorage.setItem("appUserAuth", JSON.stringify(fullUser));
  }
  sessionStorage.setItem("permissions", JSON.stringify(permissions));

  // Role-based redirect — mirrors handleLoginTRPC logic
  if (fullUser.tahfizcenter) {
    window.location.href = createPageUrl("TahfizDashboard");
    return;
  }

  if (fullUser.role === "admin" || fullUser.role === "employee" || fullUser.organisation) {
    window.location.href = createPageUrl("AdminDashboard");
    return;
  }

  window.location.href = createPageUrl("AdminDashboard");
}

export async function refreshAppUserAuth(cachedUser: any) {
  if (!cachedUser?.id) return null;

  try {
    const refreshedUser = await trpcClient.users.getUserById.query({
      id: Number(cachedUser.id),
    });

    if (refreshedUser) {
      sessionStorage.setItem("appUserAuth", JSON.stringify(refreshedUser));
      if (refreshedUser.role) {
        localStorage.setItem("appUserAuth", JSON.stringify(refreshedUser));
      }

      const permissions = await trpcClient.permission.getByUser.query({
        userId: Number(refreshedUser.id),
      });
      sessionStorage.setItem("permissions", JSON.stringify(permissions));

      return refreshedUser;
    }
  } catch (error) {
    console.error("Failed to refresh app user auth:", error);
  }

  return null;
}

export function useAdminAccess() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const isMountedRef = useRef(true);

  useEffect(() => {
    let isMounted = true;
    isMountedRef.current = true;

    const loadUser = async () => {
      try {
        const appUserAuth = sessionStorage.getItem("appUserAuth");

        if (appUserAuth) {
          const cachedUser = JSON.parse(appUserAuth);
          if (isMounted) {
            setCurrentUser(cachedUser);
          }
          return;
        }

        // sessionStorage is wiped whenever Android kills the app's process (no
        // biometrics needed to trigger this — it just happens on backgrounding).
        // localStorage survives that, so rehydrate the session from it instead
        // of forcing a fresh login every time the app is reopened.
        const persistedAuth = localStorage.getItem("appUserAuth");
        if (persistedAuth) {
          const cachedUser = JSON.parse(persistedAuth);
          const refreshedUser = await refreshAppUserAuth(cachedUser);
          if (isMounted) {
            setCurrentUser(refreshedUser);
          }
        }
      } catch (e) {
        if (isMounted) {
          setCurrentUser(null);
        }
      } finally {
        if (isMounted) {
          setLoadingUser(false);
        }
      }
    };

    loadUser();

    return () => {
      isMounted = false;
      isMountedRef.current = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const cached =
        currentUser ??
        (() => {
          const appUserAuth = sessionStorage.getItem("appUserAuth");
          return appUserAuth ? JSON.parse(appUserAuth) : null;
        })();

      if (!cached?.id) return null;

      const refreshedUser = await refreshAppUserAuth(cached);
      if (refreshedUser && isMountedRef.current) {
        setCurrentUser(refreshedUser);
      }
      return refreshedUser;
    } catch (error) {
      console.error("Failed to refresh app user auth:", error);
      return null;
    }
  }, [currentUser]);

  const role = currentUser?.role;

  const isSuperAdmin = currentUser?.role === "superadmin";
  const isAdmin = currentUser?.role === "admin";
  const isEmployee = currentUser?.role === "employee";
  const isTahfizAdmin = isAdmin && !!currentUser?.tahfizcenter?.id;
  const isOrganisationAdmin = isAdmin && !!currentUser?.organisation?.id;
  const isOrgGraveService = currentUser?.organisation?.isgraveservices;
  const isOrgCanBeDonated = !!currentUser?.organisation?.canbedonated;
  const isOrgCanManageMosque = !!currentUser?.organisation?.canmanagemosque;
  const isOrgCanManageGrave = !!currentUser?.organisation?.canmanagegrave;
  const hasAdminAccess = isSuperAdmin || isAdmin || isEmployee;

  let currentUserStates = [];
  if (isSuperAdmin) {
    currentUserStates = STATES_MY;
  } else {
    currentUserStates = Array.isArray(currentUser?.states)
      ? currentUser.states
      : [currentUser?.states].filter(Boolean);
  }

  const checkRole = {
    superadmin: isSuperAdmin,
    admin: isAdmin,
    employee: isEmployee,
    tahfiz: isTahfizAdmin,
    organisation: isOrganisationAdmin,
  };

  const userEmail = currentUser?.email ?? null;

  return {
    role,
    currentUser,
    loadingUser,
    hasAdminAccess,
    isOrgCanBeDonated,
    isOrgCanManageMosque,
    isOrgCanManageGrave,
    isSuperAdmin,
    isAdmin,
    isEmployee,
    isTahfizAdmin,
    isOrganisationAdmin,
    isOrgGraveService,
    checkRole,
    currentUserStates,
    userEmail,
    refreshUser,
  };
}

export function userGoogleAccess() {
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        setGoogleUser(getStoredGoogleUser());
      } catch (e) {
        setGoogleUser(null);
      } finally {
        setLoadingUser(false);
      }
    };

    loadUser();
  }, []);

  const gmail = googleUser?.email ?? null;

  return {
    role: googleUser ? "google" : "guest",
    googleUser,
    loadingUser,
    gmail,
  };
}

export function useLoginGoogle(options?: {
  redirectOnSuccess?: boolean;
  onLoginSuccess?: (user: any) => void;
}) {
  const { redirectOnSuccess = true, onLoginSuccess } = options ?? {};
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginGoogleMutation = trpc.auth.loginGoogle.useMutation({
    onSuccess: async (data) => {
      setLoading(false);
      setStoredGoogleAuth(data.user);
      try {
        const { initFCM } = await import("@/firebase/firebase");

        const fcmGoogleToken = await initFCM();

        if (fcmGoogleToken && data.user?.id) {
          trpcClient.google.saveDeviceToken
            .mutate({ googleUserId: Number(data.user.id), fcmGoogleToken })
            .catch((e) => console.error("[FCM] saveDeviceToken after login failed:", e));
        }
      } catch (e) {
        console.error("[FCM] FCM registration after login failed:", e);
      }
      onLoginSuccess?.(data.user);
      if (redirectOnSuccess) {
        navigate(createPageUrl("UserDashboard"));
      }
    },
    onError: (err) => {
      setLoading(false);
      // the server's messages are English i18n keys (e.g. the "already
      // registered with Google/Apple sign-in" CONFLICT); unknown ones pass through
      setError(translate(err.message));
    },
  });

  // credential: Firebase ID token from signInWithFirebase (utils/firebaseSignIn.ts).
  // name: the provider's display name — Apple sends it only on the first
  // sign-in; the server uses it only to fill an empty name.
  const login = (credential: any, name?: string | null) => {
    setError("");
    setLoading(true);

    loginGoogleMutation.mutate({
      credential,
      ...(name?.trim() ? { name: name.trim().slice(0, 100) } : {}),
    });
  };

  return { login, loading, error, setError };
}

// Lives alongside the other trpc.auth.* hooks in this file rather than in
// src/mutations/, same reasoning as loginMutation/loginGoogleMutation above.
export function useGetClientIp() {
  const { data } = trpc.auth.getClientIp.useQuery(undefined, {
    ...ipAddressQueryOptions,
  });
  return data;
}
