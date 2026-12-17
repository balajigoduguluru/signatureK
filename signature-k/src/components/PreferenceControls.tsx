"use client";

import React from "react";
import { Globe, Ruler, Coins } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import type { CurrencyCode, SizeUnit } from "@/lib/utils/currency";
import type { Locale } from "@/lib/i18n/dictionaries";

interface PreferenceControlsProps {
  compact?: boolean;
}

export function PreferenceControls({ compact = false }: PreferenceControlsProps) {
  const { currency, setCurrency, unit, setUnit, locale, setLocale, t } = usePreferences();

  if (compact) {
    return (
      <div
        className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface-1/80 px-2 py-1 text-[0.65rem] font-sans"
        role="group"
        aria-label="Regional preferences"
      >
        <button
          type="button"
          onClick={() => setCurrency(currency === "INR" ? "USD" : "INR")}
          aria-label={`${t.preferences.currency}: ${currency}`}
          title={t.preferences.currency}
          className="px-1.5 py-0.5 rounded-sm font-semibold tracking-wider text-gold hover:bg-gold/10 transition-colors cursor-pointer"
        >
          {currency === "INR" ? "₹ INR" : "$ USD"}
        </button>
        <span className="text-border" aria-hidden="true">|</span>
        <button
          type="button"
          onClick={() => setUnit(unit === "in" ? "cm" : "in")}
          aria-label={`${t.preferences.units}: ${unit}`}
          title={t.preferences.units}
          className="px-1.5 py-0.5 rounded-sm font-medium uppercase tracking-wider text-muted hover:text-foreground transition-colors cursor-pointer"
        >
          {unit}
        </button>
        <span className="text-border" aria-hidden="true">|</span>
        <select
          aria-label={t.preferences.language}
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className="bg-transparent font-medium uppercase tracking-wider text-muted hover:text-foreground focus:outline-none cursor-pointer pr-0.5"
        >
          <option value="en" className="bg-brandSurface text-brandDark">EN</option>
          <option value="hi" className="bg-brandSurface text-brandDark">HI</option>
          <option value="fr" className="bg-brandSurface text-brandDark">FR</option>
        </select>
      </div>
    );
  }

  return (
    <div
      className="flex flex-wrap items-center gap-3"
      role="group"
      aria-label="Currency, size unit, and language settings"
    >
      <div className="inline-flex items-center gap-1.5 rounded-lg border border-brandBorder bg-brandBg px-2.5 py-1.5">
        <Coins className="w-3.5 h-3.5 text-brandGold" aria-hidden="true" />
        <span className="sr-only">{t.preferences.currency}</span>
        {(["INR", "USD"] as CurrencyCode[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCurrency(c)}
            aria-pressed={currency === c}
            className={`px-2 py-0.5 rounded text-xs font-sans font-semibold transition-colors cursor-pointer ${
              currency === c ? "bg-brandGold text-black" : "text-brandMuted hover:text-brandDark"
            }`}
          >
            {c === "INR" ? "₹ INR" : "$ USD"}
          </button>
        ))}
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-brandBorder bg-brandBg px-2.5 py-1.5">
        <Ruler className="w-3.5 h-3.5 text-brandGold" aria-hidden="true" />
        <span className="sr-only">{t.preferences.units}</span>
        {(["in", "cm"] as SizeUnit[]).map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => setUnit(u)}
            aria-pressed={unit === u}
            className={`px-2 py-0.5 rounded text-xs font-sans font-semibold uppercase transition-colors cursor-pointer ${
              unit === u ? "bg-brandGold text-black" : "text-brandMuted hover:text-brandDark"
            }`}
          >
            {u}
          </button>
        ))}
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-lg border border-brandBorder bg-brandBg px-2.5 py-1.5">
        <Globe className="w-3.5 h-3.5 text-brandGold" aria-hidden="true" />
        <select
          aria-label={t.preferences.language}
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className="bg-transparent text-xs font-sans font-semibold text-brandDark focus:outline-none cursor-pointer"
        >
          <option value="en" className="bg-brandSurface text-brandDark">English</option>
          <option value="hi" className="bg-brandSurface text-brandDark">हिन्दी</option>
          <option value="fr" className="bg-brandSurface text-brandDark">Français</option>
        </select>
      </div>
    </div>
  );
}
