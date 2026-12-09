/// <reference types="vite/client" />
import { initializeApp } from "firebase/app";
import { getMessaging, getToken } from "firebase/messaging";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { Capacitor } from "@capacitor/core";

export { getToken };

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);
export const auth = getAuth(app);

// Local testing only (markdown_files/APPLE_SIGN_IN.md): with
// VITE_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099, web sign-in goes to the
// Firebase Auth emulator, with fake Google/Apple accounts. Dev server only —
// never in a `vite build` (web deploy or the Android/iOS bundle).
const authEmulatorHost = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST;
if (import.meta.env.DEV && authEmulatorHost) {
  connectAuthEmulator(auth, `http://${authEmulatorHost}`);
}

export type FCMResult = { token: string | null; reason?: string };

/**
 * Requests push notification permission and returns the device/FCM token.
 * - Native (Capacitor): uses @capacitor/push-notifications (no service worker needed).
 * - Web: uses Firebase Web SDK + service worker.
 * Returns null if permission denied or any step fails.
 */
export const initFCM = async (): Promise<string | null> => {
  const { token } = await initFCMDetailed();
  return token;
};

/** Same as initFCM(), but also reports *why* it failed — for surfacing to the user/logs. */
export const initFCMDetailed = async (): Promise<FCMResult> => {
  try {
    if (Capacitor.isNativePlatform()) {
      return await initFCMNative();
    }
    return await initFCMWeb();
  } catch (e) {
    console.error("[FCM] initFCM error:", e);
    return { token: null, reason: e?.message || String(e) };
  }
};

async function initFCMNative(): Promise<FCMResult> {
  const { PushNotifications } = await import("@capacitor/push-notifications");

  const permResult = await PushNotifications.requestPermissions();
  if (permResult.receive !== "granted") {
    console.log("[FCM] Native push permission not granted:", permResult.receive);
    return { token: null, reason: `Permission not granted (${permResult.receive})` };
  }

  return new Promise<FCMResult>((resolve) => {
    // Attach listeners BEFORE calling register() — on a refresh, register()
    // can resolve with an already-cached token almost instantly, and if the
    // listeners aren't attached yet the "registration" event is missed.
    //
    // Only these two listeners are removed on cleanup (not removeAllListeners()),
    // since that would also tear down the persistent pushNotificationReceived /
    // pushNotificationActionPerformed listeners registered in useFCM.ts.
    let registrationHandle: { remove: () => void } | undefined;
    let errorHandle: { remove: () => void } | undefined;
    const cleanup = () => {
      registrationHandle?.remove();
      errorHandle?.remove();
    };

    const timer = setTimeout(() => {
      cleanup();
      console.warn("[FCM] Native registration timed out");
      resolve({ token: null, reason: "Registration timed out after 10s (no response from FCM/APNs)" });
    }, 10_000);

    PushNotifications.addListener("registration", (token) => {
      clearTimeout(timer);
      cleanup();
      localStorage.setItem("fcmToken", token.value);
      resolve({ token: token.value });
    }).then((handle) => { registrationHandle = handle; });

    PushNotifications.addListener("registrationError", (err) => {
      clearTimeout(timer);
      cleanup();
      console.error("[FCM] Native registration error:", err);
      resolve({ token: null, reason: err?.error || JSON.stringify(err) });
    }).then((handle) => { errorHandle = handle; });

    PushNotifications.register();
  });
}

/**
 * Best-effort read of the *actual* current notification permission.
 * - Native (Capacitor): queries the OS permission directly, since a failed/timed-out
 *   registration round-trip doesn't mean the permission itself was revoked.
 * - Web: falls back to the Notification API.
 */
export const checkNotifPermission = async (): Promise<string> => {
  if (Capacitor.isNativePlatform()) {
    try {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      const result = await PushNotifications.checkPermissions();
      return result.receive;
    } catch (e) {
      console.error("[FCM] checkPermissions failed:", e);
      return "default";
    }
  }
  return "Notification" in window ? Notification.permission : "default";
};

async function initFCMWeb(): Promise<FCMResult> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    console.warn("[FCM] VITE_FIREBASE_VAPID_KEY is not set");
    return { token: null, reason: "VITE_FIREBASE_VAPID_KEY is not set" };
  }

  if (!("serviceWorker" in navigator) || !("Notification" in window)) {
    console.warn("[FCM] Service workers or Notifications not supported");
    return { token: null, reason: "Service workers or Notifications API not supported in this browser" };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.log("[FCM] Notification permission:", permission);
    return { token: null, reason: `Permission not granted (${permission})` };
  }

  try {
    await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
    const registration = await navigator.serviceWorker.ready;

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (token) {
      localStorage.setItem("fcmToken", token);
      return { token };
    }

    console.warn("[FCM] No token returned — check VAPID key and Firebase Console settings");
    return { token: null, reason: "No token returned by Firebase (check VAPID key / Firebase Console settings)" };
  } catch (e) {
    console.error("[FCM] initFCMWeb error:", e);
    return { token: null, reason: e?.message || String(e) };
  }
}
