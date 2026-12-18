// @ts-nocheck
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { PUBLIC_SITE_URL } from "@/utils/helpers";

// Android App Links: a https://qubur.mycesgroup.com/... link the app is registered for
// (intent-filter in capacitor/android/app/src/main/AndroidManifest.xml, verified through
// public/.well-known/assetlinks.json) opens the installed app instead of the browser. Capacitor
// still starts the app at its own start page, so route to the link's page here — both when the
// link launches the app (getLaunchUrl) and when it arrives while the app is open (appUrlOpen).
// Without the app installed, Android simply opens the link in the browser (the web app).
let lastHandledUrl = null;

export function useDeepLinks() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    const open = (url) => {
      if (!url || url === lastHandledUrl) return;
      let target;
      try {
        target = new URL(url);
      } catch {
        return;
      }
      if (target.origin !== PUBLIC_SITE_URL) return;
      lastHandledUrl = url;
      const path = `${target.pathname}${target.search}${target.hash}`;
      if (path && path !== "/") navigate(path);
    };

    CapacitorApp.getLaunchUrl()
      .then((launch) => open(launch?.url))
      .catch(() => {});

    const listener = CapacitorApp.addListener("appUrlOpen", (event) => open(event.url));
    return () => {
      listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [navigate]);
}
