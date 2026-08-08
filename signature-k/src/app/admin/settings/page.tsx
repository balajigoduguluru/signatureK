"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, AlertTriangle, Settings as SettingsIcon, Power } from "lucide-react";
import { listToggles, updateToggle, type FeatureToggle } from "@/lib/api/admin";

interface Notice {
  tone: "success" | "error";
  text: string;
}

function ToggleSwitch({
  isOn,
  disabled,
  onToggle,
  label,
}: {
  isOn: boolean;
  disabled?: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={`${label}: ${isOn ? "enabled" : "disabled"}`}
      disabled={disabled}
      onClick={onToggle}
      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
        isOn ? "bg-brandGold" : "bg-brandBorder"
      } ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <motion.div
        className="w-4 h-4 bg-white rounded-full shadow-md flex items-center justify-center"
        layout
        transition={{ type: "spring", stiffness: 700, damping: 30 }}
        style={{ x: isOn ? 24 : 0 }}
      >
        {isOn && <Check className="w-3 h-3 text-brandGold" />}
      </motion.div>
    </button>
  );
}

export default function AdminSettingsPage() {
  const [toggles, setToggles] = useState<FeatureToggle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const data = await listToggles();
        if (!cancelled) {
          setToggles(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load feature toggles.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleToggle = async (toggle: FeatureToggle) => {
    const nextEnabled = !toggle.is_enabled;
    setPendingId(toggle.id);
    setNotice(null);
    // Optimistic update; revert if the PATCH fails.
    setToggles((prev) =>
      prev.map((t) => (t.id === toggle.id ? { ...t, is_enabled: nextEnabled } : t))
    );
    try {
      const updated = await updateToggle(toggle.id, nextEnabled);
      setToggles((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setNotice({
        tone: "success",
        text: `"${updated.label}" is now ${updated.is_enabled ? "enabled" : "disabled"}.`,
      });
    } catch (err) {
      setToggles((prev) =>
        prev.map((t) => (t.id === toggle.id ? { ...t, is_enabled: toggle.is_enabled } : t))
      );
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to update the feature toggle.",
      });
    } finally {
      setPendingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10">
        <h1 className="font-serif text-4xl text-brandDark mb-2 flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-brandGold" />
          Platform Settings
        </h1>
        <p className="font-sans text-brandMuted text-sm">
          Flip feature flags that shape the live experience across the platform.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load feature toggles.</p>
            <p className="text-red-600 mt-0.5">{error}</p>
            <button
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-2 text-red-700 font-semibold underline hover:text-red-800"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl p-4 font-sans text-sm mb-8 flex items-start gap-3 ${
            notice.tone === "success"
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <p className="flex-1">{notice.text}</p>
          <button
            onClick={() => setNotice(null)}
            aria-label="Dismiss"
            className="text-inherit opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      <div className="bg-white border border-brandBorder rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-brandBorder">
          <h2 className="font-serif text-2xl text-zinc-900">Feature Toggles</h2>
          <p className="font-sans text-sm text-zinc-500 mt-1">
            {toggles.length} flag{toggles.length === 1 ? "" : "s"} configured in the
            feature_toggles table.
          </p>
        </div>

        {toggles.length === 0 ? (
          <div className="p-12 text-center">
            <Power className="w-8 h-8 text-brandMuted/50 mx-auto mb-3" />
            <p className="font-serif text-xl text-zinc-900 mb-1">No feature toggles yet</p>
            <p className="font-sans text-sm text-zinc-500">
              Seed the feature_toggles table to manage flags here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-brandBorder">
            {toggles.map((toggle) => (
              <li
                key={toggle.id}
                className="flex items-center justify-between gap-4 px-6 py-5 hover:bg-brandBg/30 transition-colors"
              >
                <div className="min-w-0">
                  <h3 className="font-sans text-sm font-medium text-zinc-900 truncate">
                    {toggle.label}
                  </h3>
                  <code className="font-sans text-xs text-zinc-500">{toggle.key}</code>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      toggle.is_enabled ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {toggle.is_enabled ? "Enabled" : "Disabled"}
                  </span>
                  {pendingId === toggle.id && (
                    <Loader2 className="w-4 h-4 animate-spin text-brandGold" />
                  )}
                  <ToggleSwitch
                    isOn={toggle.is_enabled}
                    disabled={pendingId !== null}
                    label={toggle.label}
                    onToggle={() => handleToggle(toggle)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="p-6 bg-brandBg/50 border-t border-brandBorder rounded-b-2xl">
          <p className="font-sans text-xs text-zinc-500 text-center">
            Changes persist to the feature_toggles table immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
