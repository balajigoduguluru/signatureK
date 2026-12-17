"use client";

import React, { createContext, useContext, useEffect, useCallback, useMemo, useSyncExternalStore } from "react";
import {
  formatAlbumSize,
  formatPrice as formatCurrencyPrice,
  type CurrencyCode,
  type SizeUnit,
} from "@/lib/utils/currency";
import { DICTIONARIES, type Locale, type TranslationDictionary } from "@/lib/i18n/dictionaries";

const STORAGE_KEYS = {
  currency: "sk-currency",
  unit: "sk-unit",
  locale: "sk-locale",
} as const;

const PREF_EVENT = "sk-preferences-changed";
const SERVER_SNAPSHOT = "INR|in|en";

function readSnapshot(): string {
  try {
    const rawC = localStorage.getItem(STORAGE_KEYS.currency);
    const currency: CurrencyCode = rawC === "USD" ? "USD" : "INR";

    const rawU = localStorage.getItem(STORAGE_KEYS.unit);
    const unit: SizeUnit = rawU === "cm" ? "cm" : "in";

    const rawL = localStorage.getItem(STORAGE_KEYS.locale);
    const locale: Locale = rawL === "hi" || rawL === "fr" ? rawL : "en";

    return `${currency}|${unit}|${locale}`;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

function getServerSnapshot(): string {
  return SERVER_SNAPSHOT;
}

interface PreferencesContextValue {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  unit: SizeUnit;
  setUnit: (unit: SizeUnit) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationDictionary;
  formatPrice: (amountInINR: number) => string;
  formatSize: (sizeValue: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
  const [currencyStr, unitStr, localeStr] = snapshot.split("|");
  const currency: CurrencyCode = currencyStr === "USD" ? "USD" : "INR";
  const unit: SizeUnit = unitStr === "cm" ? "cm" : "in";
  const locale: Locale = localeStr === "hi" || localeStr === "fr" ? localeStr : "en";

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    try {
      localStorage.setItem(STORAGE_KEYS.currency, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const setUnit = useCallback((next: SizeUnit) => {
    try {
      localStorage.setItem(STORAGE_KEYS.unit, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.locale, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const formatPrice = useCallback(
    (amountInINR: number) => formatCurrencyPrice(amountInINR, currency),
    [currency]
  );

  const formatSize = useCallback(
    (sizeValue: string) => formatAlbumSize(sizeValue, unit),
    [unit]
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      currency,
      setCurrency,
      unit,
      setUnit,
      locale,
      setLocale,
      t: DICTIONARIES[locale],
      formatPrice,
      formatSize,
    }),
    [currency, setCurrency, unit, setUnit, locale, setLocale, formatPrice, formatSize]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside a PreferencesProvider");
  }
  return ctx;
}
