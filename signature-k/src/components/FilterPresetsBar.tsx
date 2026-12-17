"use client";

import React, { useState } from "react";
import { Bookmark, Plus, RotateCcw, X } from "lucide-react";
import type { FilterPreset } from "@/lib/hooks/useFilterPresets";

interface FilterPresetsBarProps<T> {
  presets: FilterPreset<T>[];
  onSavePreset: (name: string) => void;
  onApplyPreset: (filters: T) => void;
  onDeletePreset: (id: string) => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
  tone?: "dark" | "light";
}

export function FilterPresetsBar<T>({
  presets,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  onClearAll,
  hasActiveFilters,
  tone = "dark",
}: FilterPresetsBarProps<T>) {
  const [isSaving, setIsSaving] = useState(false);
  const [presetName, setPresetName] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    onSavePreset(presetName.trim());
    setPresetName("");
    setIsSaving(false);
  };

  const labelClass = tone === "light" ? "text-zinc-500" : "text-brandMuted";
  const chipClass =
    tone === "light"
      ? "bg-zinc-100 border-zinc-200 text-zinc-700 hover:border-brandGold"
      : "bg-brandBg border-brandBorder text-brandDark hover:border-brandGold";
  const inputClass =
    tone === "light"
      ? "bg-white border-zinc-300 text-zinc-900"
      : "bg-brandBg border-brandBorder text-brandDark";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-brandBorder/60">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1.5 font-sans text-xs font-medium ${labelClass}`}>
          <Bookmark className="w-3.5 h-3.5 text-brandGold" />
          Saved Presets:
        </span>

        {presets.length === 0 ? (
          <span className={`font-sans text-xs ${labelClass} opacity-75`}>None saved yet</span>
        ) : (
          presets.map((preset) => (
            <span
              key={preset.id}
              className={`inline-flex items-center gap-1.5 border rounded-lg px-2.5 py-1 text-xs font-sans transition-colors ${chipClass}`}
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset.filters)}
                className="font-medium hover:text-brandGold transition-colors cursor-pointer"
              >
                {preset.name}
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                aria-label={`Remove preset ${preset.name}`}
                className="opacity-60 hover:opacity-100 hover:text-red-500 transition-opacity cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {isSaving ? (
          <form onSubmit={handleSave} className="flex items-center gap-2">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name..."
              autoFocus
              className={`border rounded-lg px-2.5 py-1 font-sans text-xs outline-none focus:border-brandGold ${inputClass}`}
            />
            <button
              type="submit"
              className="bg-brandGold text-black font-sans text-xs font-semibold px-2.5 py-1 rounded-lg hover:bg-brandGoldHover transition-colors cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSaving(false);
                setPresetName("");
              }}
              className={`font-sans text-xs px-2 py-1 ${labelClass} hover:text-brandGold cursor-pointer`}
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsSaving(true)}
            className="inline-flex items-center gap-1 border border-brandBorder rounded-lg px-2.5 py-1 font-sans text-xs font-medium text-brandGold hover:bg-brandGold/10 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Save Current Filters
          </button>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className={`inline-flex items-center gap-1 font-sans text-xs font-medium ${labelClass} hover:text-brandGold transition-colors cursor-pointer px-2 py-1`}
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
