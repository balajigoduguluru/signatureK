"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Search, ArrowRight } from "lucide-react";
import {
  ATELIER_NAV_LEFT,
  ATELIER_NAV_RIGHT,
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_ANNOUNCEMENT_HREF,
} from "./heroConfig";

export interface AtelierNavbarProps {
  announcement?: string | null;
  announcementHref?: string;
  heroSentinelId?: string;
  onOpenCommandPalette?: () => void;
}

export function triggerCommandPaletteShortcut(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      bubbles: true,
    })
  );
}

export function AtelierNavbar({
  announcement = DEFAULT_ANNOUNCEMENT,
  announcementHref = DEFAULT_ANNOUNCEMENT_HREF,
  heroSentinelId = "atelier-hero",
  onOpenCommandPalette,
}: AtelierNavbarProps) {
  const pathname = usePathname();
  const isHomeRoute = pathname === "/";

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [heroVisible, setHeroVisible] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawerButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Scroll-polarity observer: translucent dark glass while hero is visible on home route,
  // adapting to theme-aware frosted surface once scrolled past the hero or on sub-routes.
  useEffect(() => {
    if (!isHomeRoute || typeof IntersectionObserver === "undefined") {
      return;
    }

    const target = document.getElementById(heroSentinelId);
    if (!target) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setHeroVisible(entry.isIntersecting);
        }
      },
      {
        rootMargin: "-88px 0px 0px 0px",
        threshold: 0,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [heroSentinelId, isHomeRoute]);

  const overDarkHero = isHomeRoute && heroVisible;

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  // Accessible mobile drawer: Escape close, Tab/Shift+Tab focus trap, body scroll lock, focus restoration
  useEffect(() => {
    if (!drawerOpen) return;

    const fallbackTrigger = menuButtonRef.current;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const raf = window.requestAnimationFrame(() => {
      closeDrawerButtonRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;

      const returnTarget = previousFocusRef.current ?? fallbackTrigger;
      if (returnTarget && document.body.contains(returnTarget)) {
        returnTarget.focus();
      }
    };
  }, [drawerOpen, closeDrawer]);

  const handleOpenCommandPalette = () => {
    if (onOpenCommandPalette) {
      onOpenCommandPalette();
    } else {
      triggerCommandPaletteShortcut();
    }
  };

  const showAnnouncement = Boolean(announcement && announcement.trim().length > 0 && !announcementDismissed);

  const navSurfaceClass = overDarkHero
    ? "bg-surface-glass-dark border-b border-border-glass-dark text-[#FAF9F6]"
    : "bg-surface-glass-dark light:bg-surface-glass-light border-b border-border-glass-dark light:border-border-glass-light text-ink-primary";

  const linkMutedClass = overDarkHero
    ? "text-[#D4D0C7] hover:text-[#FAF9F6]"
    : "text-ink-secondary hover:text-ink-primary";

  const logoBorderClass = overDarkHero
    ? "border-[rgba(250,249,246,0.22)] text-[#FAF9F6]"
    : "border-hairline-strong text-ink-primary";

  const paletteButtonClass = overDarkHero
    ? "bg-[rgba(250,249,246,0.06)] border-border-glass-dark text-[#D4D0C7] hover:text-[#FAF9F6] hover:border-[#C9A86A]/60"
    : "bg-surface-elevated/70 border-hairline text-ink-secondary hover:text-ink-primary hover:border-accent-signature/60";

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-[var(--z-sticky)] transition-colors duration-300 motion-reduce:transition-none">
        {/* Slim Top Announcement Strip */}
        {showAnnouncement && (
          <div
            data-testid="atelier-announcement"
            className="w-full bg-[#09090B] text-[#D4D0C7] border-b border-[rgba(250,249,246,0.10)] px-4 sm:px-6"
          >
            <div className="max-w-[1440px] mx-auto h-8 flex items-center justify-between gap-3 text-[11px] font-sans">
              <div className="flex-1 hidden sm:block" aria-hidden="true" />
              <Link
                href={announcementHref}
                className="inline-flex items-center gap-2 tracking-[0.08em] text-[#FAF9F6]/90 hover:text-[#C9A86A] transition-colors truncate focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A] rounded-[2px]"
              >
                <span className="truncate">{announcement}</span>
                <span aria-hidden="true" className="text-[#C9A86A] font-mono text-[10px] uppercase tracking-widest shrink-0">
                  Inquire →
                </span>
              </Link>
              <div className="flex-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setAnnouncementDismissed(true)}
                  aria-label="Dismiss announcement"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-[2px] text-[#D4D0C7]/75 hover:text-[#FAF9F6] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Adaptive Sticky Frosted Split Bar */}
        <div
          data-polarity={overDarkHero ? "dark-hero" : "scrolled"}
          className={`w-full backdrop-blur-md transition-colors duration-300 motion-reduce:transition-none ${navSurfaceClass}`}
        >
          <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-6 lg:px-10 grid grid-cols-2 lg:grid-cols-12 items-center gap-4">
            {/* Left Desktop Links */}
            <nav
              aria-label="Primary sections"
              className="hidden lg:flex lg:col-span-5 items-center gap-7"
            >
              {ATELIER_NAV_LEFT.map((item) => {
                const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`font-sans text-xs uppercase tracking-[0.16em] whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent-signature rounded-[2px] ${
                      isActive
                        ? overDarkHero
                          ? "text-[#FAF9F6] border-[#C9A86A]"
                          : "text-ink-primary border-accent-signature"
                        : `${linkMutedClass} border-transparent`
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Center: Bracketed Hairline [ S | K ] Monogram */}
            <div className="lg:col-span-2 flex items-center justify-start lg:justify-center">
              <Link
                href="/"
                aria-label="Signature K — Return to Atelier Home"
                className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-[2px] font-serif text-sm tracking-[0.24em] uppercase whitespace-nowrap shrink-0 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${logoBorderClass}`}
              >
                <span aria-hidden="true" className="text-[#C9A86A] font-mono text-xs">[</span>
                <span>S</span>
                <span aria-hidden="true" className="h-3.5 w-px bg-current opacity-40" />
                <span>K</span>
                <span aria-hidden="true" className="text-[#C9A86A] font-mono text-xs">]</span>
              </Link>
            </div>

            {/* Right Desktop Links, Command Palette & Commission CTA + Mobile Trigger */}
            <div className="lg:col-span-5 flex items-center justify-end gap-4 xl:gap-5">
              <nav
                aria-label="Atelier destinations"
                className="hidden lg:flex items-center gap-5 xl:gap-6"
              >
                {ATELIER_NAV_RIGHT.map((item) => {
                  const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`font-sans text-xs uppercase tracking-[0.15em] whitespace-nowrap shrink-0 py-1 border-b transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent-signature rounded-[2px] ${
                        isActive
                          ? overDarkHero
                            ? "text-[#FAF9F6] border-[#C9A86A]"
                            : "text-ink-primary border-accent-signature"
                          : `${linkMutedClass} border-transparent`
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={handleOpenCommandPalette}
                aria-label="Open Studio Command Palette (⌘K)"
                className={`hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-[2px] border text-xs font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${paletteButtonClass}`}
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>⌘K</span>
              </button>

              <Link
                href="/upload"
                className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 text-[11px] font-sans font-semibold uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-all duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                Commission
              </Link>

              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-controls="atelier-mobile-drawer"
                aria-label="Open navigation menu"
                className={`lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[2px] border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                  overDarkHero
                    ? "border-border-glass-dark text-[#FAF9F6] hover:border-[#C9A86A]"
                    : "border-hairline text-ink-primary hover:border-accent-signature"
                }`}
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Accessible Mobile Navigation Drawer */}
      {drawerOpen && (
        <div
          id="atelier-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Atelier mobile navigation"
          className="lg:hidden fixed inset-0 z-[var(--z-drawer)] flex justify-end bg-surface-scrim backdrop-blur-sm animate-fade-in motion-reduce:animate-none"
          onClick={closeDrawer}
        >
          <div
            ref={drawerRef}
            className="w-full max-w-sm h-full bg-surface-canvas text-ink-primary border-l border-hairline-strong shadow-drawer flex flex-col justify-between p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-hairline">
                <span className="inline-flex items-center gap-2 font-serif text-sm tracking-[0.24em] uppercase text-ink-primary">
                  <span aria-hidden="true" className="text-accent-signature-text font-mono text-xs">[</span>
                  <span>S | K</span>
                  <span aria-hidden="true" className="text-accent-signature-text font-mono text-xs">]</span>
                </span>
                <button
                  ref={closeDrawerButtonRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close navigation menu"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[2px] border border-hairline text-ink-secondary hover:text-ink-primary hover:border-accent-signature transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Mobile menu links" className="mt-6 flex flex-col divide-y divide-hairline">
                {[...ATELIER_NAV_LEFT, ...ATELIER_NAV_RIGHT].map((item) => {
                  const isActive =
                    pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={`mobile-${item.label}`}
                      href={item.href}
                      onClick={closeDrawer}
                      aria-current={isActive ? "page" : undefined}
                      className={`min-h-[44px] flex items-center justify-between py-3 px-1 font-serif text-lg tracking-wide transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px] ${
                        isActive ? "text-accent-signature-text" : "text-ink-primary hover:text-accent-signature-text"
                      }`}
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 border-t border-hairline space-y-3">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  handleOpenCommandPalette();
                }}
                className="w-full min-h-[44px] inline-flex items-center justify-between px-4 py-2.5 rounded-[2px] bg-surface-elevated border border-hairline text-ink-secondary hover:text-ink-primary text-xs font-mono cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span className="inline-flex items-center gap-2 font-sans">
                  <Search className="w-4 h-4 text-accent-signature" aria-hidden="true" />
                  <span>Quick Studio Search</span>
                </span>
                <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-canvas border border-hairline text-[11px]">
                  ⌘K
                </kbd>
              </button>

              <Link
                href="/upload"
                onClick={closeDrawer}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[2px] bg-accent-signature hover:bg-accent-signature-hover text-ink-on-accent border border-accent-signature-active/40 text-xs uppercase tracking-[0.16em] font-semibold focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              >
                <span>Commission an Edition</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
