"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface FilterPreset<T> {
  id: string;
  name: string;
  filters: T;
  createdAt: string;
}

const PRESETS_EVENT = "sk-filter-presets-changed";

function getServerSnapshot(): string {
  return "[]";
}

export function useFilterPresets<T>(storageKey: string) {
  const subscribe = useCallback(
    (callback: () => void) => {
      window.addEventListener("storage", callback);
      window.addEventListener(PRESETS_EVENT, callback);
      return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(PRESETS_EVENT, callback);
      };
    },
    []
  );

  const getSnapshot = useCallback(() => {
    try {
      return localStorage.getItem(storageKey) ?? "[]";
    } catch {
      return "[]";
    }
  }, [storageKey]);

  const rawJson = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const presets = useMemo<FilterPreset<T>[]>(() => {
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      return Array.isArray(parsed) ? (parsed as FilterPreset<T>[]) : [];
    } catch {
      return [];
    }
  }, [rawJson]);

  const persist = useCallback(
    (next: FilterPreset<T>[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        window.dispatchEvent(new Event(PRESETS_EVENT));
      } catch {
        // Ignore storage quota errors
      }
    },
    [storageKey]
  );

  const savePreset = useCallback(
    (name: string, filters: T) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const newPreset: FilterPreset<T> = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: trimmed,
        filters,
        createdAt: new Date().toISOString(),
      };
      persist([
        newPreset,
        ...presets.filter((p) => p.name.toLowerCase() !== trimmed.toLowerCase()),
      ]);
    },
    [persist, presets]
  );

  const deletePreset = useCallback(
    (id: string) => {
      persist(presets.filter((p) => p.id !== id));
    },
    [persist, presets]
  );

  return { presets, savePreset, deletePreset };
}
