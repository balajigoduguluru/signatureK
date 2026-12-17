"use client";

import React, { useState } from "react";
import { Download, X } from "lucide-react";
import { usePWAInstall } from "@/lib/hooks/usePWAInstall";

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Signature K App"
        className="inline-flex items-center gap-1.5 rounded-sm border border-gold/40 px-3 py-1.5 font-sans text-[0.65rem] font-semibold uppercase tracking-widest text-gold hover:bg-gold/10 transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden xl:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install Signature K on iOS"
          className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1.5 font-sans text-[0.65rem] font-semibold uppercase tracking-widest text-muted hover:text-gold transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl bg-brandSurface border border-brandBorder p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <h3 id="ios-install-title" className="font-serif text-xl text-brandDark">
                  Install Signature K
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="p-1.5 rounded-full text-brandMuted hover:text-brandDark cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="font-sans text-sm text-brandMuted leading-relaxed">
                1. Tap the <strong className="text-brandDark">Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong className="text-brandDark">Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-brandGold py-2.5 font-sans text-xs font-semibold uppercase tracking-widest text-black hover:bg-brandGoldHover transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
