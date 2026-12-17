"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Compass, DollarSign, Ruler, FileText, ArrowRight, X, Sparkles } from "lucide-react";
import { usePreferences } from "./PreferencesProvider";

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: "Navigation" | "Atelier Tools" | "Preferences";
  icon: typeof Compass;
  action: () => void;
  shortcut?: string;
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();
  const { currency, setCurrency, unit, setUnit } = usePreferences();
  const paletteRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  // Listen for Cmd+K or Ctrl+K and trap focus when open
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        close();
      } else if (e.key === "Tab" && isOpen && paletteRef.current) {
        const focusables = paletteRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, close]);

  // Save/restore active focus across open/close
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      return () => {
        const target = previousFocusRef.current;
        if (target && document.body.contains(target)) {
          target.focus();
        }
      };
    }
  }, [isOpen]);

  const commands: CommandItem[] = useMemo(() => [
    {
      id: "nav-home",
      title: "Atelier Home",
      subtitle: "Fine-art monographs & heirloom showcase",
      category: "Navigation",
      icon: Compass,
      action: () => { router.push("/"); close(); },
    },
    {
      id: "nav-pricing",
      title: "Bespoke Pricing Configurator",
      subtitle: "Custom dimensions, spread rates & instant receipt",
      category: "Navigation",
      icon: DollarSign,
      action: () => { router.push("/pricing"); close(); },
    },
    {
      id: "nav-upload",
      title: "Order Intake & Drive Verification",
      subtitle: "Submit project specifications & Google Drive assets",
      category: "Navigation",
      icon: FileText,
      action: () => { router.push("/upload"); close(); },
    },
    {
      id: "nav-portfolio",
      title: "Portfolio Monograph Gallery",
      subtitle: "Explore handcrafted archival editions",
      category: "Navigation",
      icon: Sparkles,
      action: () => { router.push("/portfolio"); close(); },
    },
    {
      id: "nav-portal",
      title: "Client Portal & Orders",
      subtitle: "Track live binding stages & proof reviews",
      category: "Navigation",
      icon: FileText,
      action: () => { router.push("/portal/orders"); close(); },
    },
    {
      id: "nav-admin-pipeline",
      title: "Admin Studio OS Pipeline",
      subtitle: "Manage production queue, assign bookbinders & review specs",
      category: "Navigation",
      icon: Compass,
      action: () => { router.push("/admin/orders"); close(); },
    },
    {
      id: "pref-currency",
      title: `Switch Currency to ${currency === "INR" ? "USD ($)" : "INR (₹)"}`,
      subtitle: `Current active pricing display: ${currency === "INR" ? "Indian Rupee (₹)" : "US Dollar ($)"}`,
      category: "Preferences",
      icon: DollarSign,
      action: () => {
        setCurrency(currency === "INR" ? "USD" : "INR");
        close();
      },
    },
    {
      id: "pref-units",
      title: `Switch Dimension Units to ${unit === "in" ? "Centimeters (cm)" : "Inches (in)"}`,
      subtitle: `Current measurement system: ${unit === "in" ? "Inches" : "Centimeters"}`,
      category: "Preferences",
      icon: Ruler,
      action: () => {
        setUnit(unit === "in" ? "cm" : "in");
        close();
      },
    },
  ], [router, close, currency, setCurrency, unit, setUnit]);

  const filtered = useMemo(() => {
    if (!query.trim()) return commands;
    const lower = query.toLowerCase().trim();
    return commands.filter(
      (c) =>
        c.title.toLowerCase().includes(lower) ||
        (c.subtitle && c.subtitle.toLowerCase().includes(lower)) ||
        c.category.toLowerCase().includes(lower)
    );
  }, [commands, query]);

  // Keyboard navigation inside list
  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % (filtered.length || 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].action();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Command Palette"
      className="fixed inset-0 z-[var(--z-command)] flex items-start justify-center pt-20 px-4 bg-surface-scrim backdrop-blur-sm animate-fade-in motion-reduce:animate-none"
      onClick={close}
    >
      <div
        ref={paletteRef}
        className="relative w-full max-w-2xl bg-surface-elevated border border-hairline-strong rounded-[4px] shadow-monograph overflow-hidden motion-reduce:transform-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-hairline">
          <Search className="w-5 h-5 text-accent-signature flex-shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command, jump to page, or switch studio settings..."
            autoFocus
            className="w-full bg-transparent text-ink-primary placeholder:text-ink-muted text-sm outline-none"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Close Command Palette"
            className="p-1 text-ink-muted hover:text-ink-primary rounded-[2px] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent-signature"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div role="status" className="p-8 text-center text-sm text-ink-muted">
              No atelier commands found matching &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`w-full flex items-center justify-between p-3 rounded-[2px] text-left transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent-signature ${
                    isSelected
                      ? "bg-surface-gallery text-ink-primary border border-accent-signature/30"
                      : "text-ink-secondary hover:bg-surface-gallery/50 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-[2px] ${
                        isSelected
                          ? "bg-accent-signature/20 text-accent-signature"
                          : "bg-surface-canvas text-ink-muted"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{item.title}</div>
                      {item.subtitle && (
                        <div className="text-xs text-ink-muted truncate">{item.subtitle}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-[10px] tracking-wider uppercase text-ink-faint px-1.5 py-0.5 rounded-[2px] bg-surface-canvas border border-hairline font-mono">
                      {item.category}
                    </span>
                    <ArrowRight
                      className={`w-4 h-4 transition-transform motion-reduce:transform-none ${
                        isSelected ? "text-accent-signature translate-x-0.5" : "text-ink-faint"
                      }`}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-surface-canvas border-t border-hairline text-[11px] text-ink-muted">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary">↑</kbd>{" "}
              <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary">↓</kbd> navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary">↵</kbd> select
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-ink-secondary">esc</kbd> dismiss
            </span>
          </div>
          <div className="text-accent-signature-text font-serif tracking-wide">
            Signature K Atelier
          </div>
        </div>
      </div>
    </div>
  );
}
