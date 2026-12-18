import * as Sentry from '@sentry/react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { showSuccess } from '@/components/ToastrNotification';

let cachedGeo: any = null;

export function captureError(message: string, tags?: Record<string, string>, extra?: Record<string, any>) {
  Sentry.captureException(new Error(message), { tags, extra });
}

export function getLabelFromId(arrayList = [], typeId, key = 'name') {
  if (!arrayList || arrayList.length === 0 || !typeId) return '-';

  const item = arrayList.find(t => t.id === typeId);
  return item?.[key] ?? '-';
}

export async function hashPassword(password: string): Promise<string> {
  if (!password) {
    throw new Error("Password is required");
  }

  // Encode the password as UTF-8
  const encoder = new TextEncoder();
  const data = encoder.encode(password);

  // Hash using SHA-256
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  // Convert hash to hex string
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashed = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");

  return hashed;
}

function deg2rad(deg: number) {
  return deg * (Math.PI/180);
}

export function getDistanceFromLatLonInKm(
  lat1: number, lon1: number,
  lat2: number, lon2: number
) {
  const R = 6371; // Earth radius in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  ;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

export function calculateAge(deadOfBirth, deadOfDeath) {
  if (!deadOfBirth || !deadOfDeath) return 0;
  const birth = new Date(deadOfBirth);
  const death = new Date(deadOfDeath);
  let age = death.getFullYear() - birth.getFullYear();
  const m = death.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && death.getDate() < birth.getDate())) age--;
  return age;
};

export async function getMalaysiaGeo() {
  if (cachedGeo) return cachedGeo;
  const res = await fetch('/Geo_MY.json');
  cachedGeo = await res.json();
  return cachedGeo;
}

export function openDirections(latitude, longitude) {
  if (latitude && longitude) {
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
      '_blank'
    );
  }
}

// Public address of the deployed web app. Shared links must point here: inside the Android app the
// page runs at https://localhost (Capacitor serves the bundled dist/), which means nothing to whoever
// receives the link. The app's App Links (AndroidManifest.xml + public/.well-known/assetlinks.json)
// open these URLs straight in the app when it's installed; otherwise they open in the browser.
export const PUBLIC_SITE_URL = (import.meta.env.VITE_APP_URL || "https://qubur.mycesgroup.com").replace(/\/$/, "");

/**
 * Turns a link to one of this app's own pages into its public qubur.mycesgroup.com address (path,
 * query and hash kept; the path lower-cased like createPageUrl, since the router ignores case but
 * Android App Link matching doesn't). Links to other sites are returned unchanged.
 */
export function toPublicUrl(url: string): string {
  try {
    const parsed = new URL(url, window.location.href);
    const isOwnPage =
      parsed.origin === window.location.origin || parsed.origin === PUBLIC_SITE_URL;
    if (!isOwnPage) return parsed.href;
    return `${PUBLIC_SITE_URL}${parsed.pathname.toLowerCase()}${parsed.search}${parsed.hash}`;
  } catch {
    return url;
  }
}

export async function shareLink({
  title, text, url,
}: {
  title?: string; text?: string; url?: string;
}) {
  const shareUrl = toPublicUrl(url || window.location.href);

  // Android app: the WebView has no navigator.share, so use the native share sheet
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({
        title: title || document.title,
        text: text || undefined,
        url: shareUrl,
        dialogTitle: title || document.title,
      });
      return;
    } catch (error) {
      // the user closing the sheet also rejects; only fall back to copying on a real failure
      if (/cancel/i.test(String((error as Error)?.message ?? error))) return;
    }
  }

  if (navigator.share) {
    try {
      await navigator.share({
        title: title || document.title,
        text: text || '',
        url: shareUrl,
      });
    } catch (error) {
      if (error.name !== 'AbortError') {
        await navigator.clipboard.writeText(shareUrl);
        showSuccess('Link copied');
      }
    }
  } else {
    await navigator.clipboard.writeText(shareUrl);
    showSuccess('Link copied');
  }
}

export function requestLocation() {
  sessionStorage.removeItem('user_location');
  window.location.reload(); 
};

export function activityLogError(error: any) {
  return JSON.stringify({
    message: error?.message,
    code: error?.data?.code ?? error?.code,
    httpStatus: error?.data?.httpStatus,
    path: error?.data?.path,
  });
}

export function trimEmptyArray(dataArray) {
  return (dataArray || []).filter(s => s && s.trim() !== '')
}

export function clearQueryParams() {
  if (typeof window !== "undefined") {
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
    return cleanUrl;
  }

  return null;
}

export function showEarthDistance(distanceMeters?: number | null): string {
  if (distanceMeters == null || isNaN(distanceMeters)) return '-';

  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)}m`;
  } else {
    return `${(distanceMeters / 1000).toFixed(1)}km`;
  }
}

export function formatRM(value: number | string | null | undefined) {
  const num = Number(value ?? 0);

  return `RM ${num.toLocaleString("ms-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '-';
  return new Date(d).toLocaleDateString("en-MY");
}

export function getNextGraveLotLabel(
  existingLabels: (string | null | undefined)[],
): string | null {
  const parsed = existingLabels
    .map((label) => {
      const match = String(label ?? "").match(/^(.*?)(\d+)\s*$/);
      if (!match) return null;
      return { prefix: match[1], numStr: match[2], num: parseInt(match[2], 10) };
    })
    .filter((entry): entry is { prefix: string; numStr: string; num: number } => !!entry);

  if (parsed.length === 0) return null;

  const last = parsed.reduce((max, entry) => (entry.num > max.num ? entry : max));
  const nextNum = last.num + 1;
  const nextNumStr = last.numStr.startsWith("0")
    ? String(nextNum).padStart(last.numStr.length, "0")
    : String(nextNum);

  return `${last.prefix}${nextNumStr}`;
}

const GPS_STATE_MAP: Record<string, string> = {
  "penang": "Pulau Pinang",
  "federal territory of kuala lumpur": "Kuala Lumpur",
  "wilayah persekutuan kuala lumpur": "Kuala Lumpur",
  "federal territory of labuan": "Labuan",
  "labuan federal territory": "Labuan",
  "wilayah persekutuan labuan": "Labuan",
  "federal territory of putrajaya": "Putrajaya",
  "wilayah persekutuan putrajaya": "Putrajaya",
};

export function resolveGpsState(raw: string | undefined, statesList: string[]): string | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  return (
    GPS_STATE_MAP[lower] ??
    statesList.find((s) => s.toLowerCase() === lower) ??
    null
  );
}

export function parseDobFromIcNumber(icnumber: string) {
  const digits = (icnumber || "").replace(/\D/g, "");
  if (digits.length < 6) return "";

  const yy = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const day = Number(digits.slice(4, 6));
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";

  const currentYY = new Date().getFullYear() % 100;
  const year = (yy <= currentYY ? 2000 : 1900) + yy;

  const parsed = new Date(year, month - 1, day);
  const isValidCalendarDate =
    parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day;
  if (!isValidCalendarDate) return "";

  const pad = (n) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function formatICNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 12);
  const trailingHyphen = value.endsWith("-");
  if (digits.length <= 6)
    return digits.length === 6 && trailingHyphen ? `${digits}-` : digits;
  if (digits.length <= 8) {
    const base = `${digits.slice(0, 6)}-${digits.slice(6)}`;
    return digits.length === 8 && trailingHyphen ? `${base}-` : base;
  }
  return `${digits.slice(0, 6)}-${digits.slice(6, 8)}-${digits.slice(8)}`;
}

export function isCompleteICNumber(value: string) {
  return (value || "").replace(/\D/g, "").length === 12;
}

export function capitalizeWords(value: string) {
  return (value || "").replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export function capitalizeFirst(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

