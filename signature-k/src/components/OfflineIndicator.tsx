"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { useOnlineStatus } from "@/lib/hooks/useOnlineStatus";
import { usePreferences } from "@/components/PreferencesProvider";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = usePreferences();
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
        console.warn("[PWA] Service worker registration failed:", err);
      });
    }
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const handleOffline = () => {
      if (timer) clearTimeout(timer);
      setShowReconnected(false);
    };

    const handleOnline = () => {
      setShowReconnected(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setShowReconnected(false), 3500);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (isOnline && !showReconnected) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-[90] flex items-center gap-2.5 rounded-xl px-4 py-2.5 font-sans text-xs font-medium shadow-2xl border backdrop-blur-md transition-all ${
        !isOnline
          ? "bg-amber-950/90 border-amber-500/40 text-amber-100"
          : "bg-emerald-950/90 border-emerald-500/40 text-emerald-100"
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{t.offline.banner}</span>
        </>
      ) : (
        <>
          <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{t.offline.reconnected}</span>
        </>
      )}
    </div>
  );
}
