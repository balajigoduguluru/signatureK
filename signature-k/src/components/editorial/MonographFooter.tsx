"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { submitEnquiry } from "@/lib/api/enquiries";
import { triggerCommandPaletteShortcut } from "./AtelierNavbar";
import { validatePrivateViewingEmail } from "./closingData";

export interface MonographFooterProps {
  onOpenCommandPalette?: () => void;
  copyrightYear?: number;
}

const SITEMAP_COLUMNS = [
  {
    heading: "Editions & Archive",
    links: [
      { label: "Monograph Editions", href: "/#editions" },
      { label: "Selected Commissions", href: "/#portfolio" },
      { label: "Commission Tiers", href: "/#packages" },
      { label: "Pricing Configurator", href: "/pricing" },
    ],
  },
  {
    heading: "Atelier Services",
    links: [
      { label: "Bindery Process", href: "/#process" },
      { label: "Our Story", href: "/our-story" },
      { label: "Services", href: "/services" },
      { label: "Journal", href: "/blog" },
    ],
  },
  {
    heading: "Client Studio",
    links: [
      { label: "Client Portal", href: "/portal/dashboard" },
      { label: "Commission Upload", href: "/upload" },
      { label: "Contact Atelier", href: "/contact" },
      { label: "Policies & Archival Care", href: "/policies" },
    ],
  },
] as const;

export function MonographFooter({
  onOpenCommandPalette,
  copyrightYear = new Date().getFullYear(),
}: MonographFooterProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleOpenCommandPalette = () => {
    if (onOpenCommandPalette) {
      onOpenCommandPalette();
    } else {
      triggerCommandPaletteShortcut();
    }
  };

  const handlePrivateViewingSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmittedEmail(null);

    const validationError = validatePrivateViewingEmail(email);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const trimmedEmail = email.trim();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      await submitEnquiry({
        name: "Private Viewing Invite",
        email: trimmedEmail,
        message: "Requested a Private Viewing Invite and swatch folio from the Monograph Footer.",
        source: "website",
      });
      setSubmittedEmail(trimmedEmail);
      setEmail("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to dispatch invite request right now. Please write to signaturek.memories@gmail.com."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="dark relative bg-[#09090B] text-[#FAF9F6] border-t border-[rgba(250,249,246,0.10)] overflow-x-clip pt-16 sm:pt-24 pb-10">
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Top Row: Brand, Command Palette & Private Viewing Invite + Sitemap Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 pb-14 border-b border-[rgba(250,249,246,0.08)]">
          {/* Brand + Command Palette + Private Viewing Invite (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <Link
                href="/"
                aria-label="Signature K — Return to top"
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-[rgba(250,249,246,0.22)] rounded-[2px] font-serif text-sm tracking-[0.24em] uppercase text-[#FAF9F6] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
              >
                <span aria-hidden="true" className="text-[#C9A86A] font-mono text-xs">[</span>
                <span>S</span>
                <span aria-hidden="true" className="h-3.5 w-px bg-current opacity-40" />
                <span>K</span>
                <span aria-hidden="true" className="text-[#C9A86A] font-mono text-xs">]</span>
              </Link>

              <button
                type="button"
                onClick={handleOpenCommandPalette}
                aria-label="Open Command Palette (⌘K)"
                className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[2px] border border-border-glass-dark bg-surface-glass-dark hover:border-[#C9A86A] text-xs font-mono text-[#D4D0C7] hover:text-[#FAF9F6] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
              >
                <Search className="w-3.5 h-3.5 text-[#C9A86A]" aria-hidden="true" />
                <span>Studio Index</span>
                <kbd className="px-1.5 py-0.5 rounded-[2px] bg-[#09090B] border border-[rgba(250,249,246,0.16)] text-[10px]">
                  ⌘K
                </kbd>
              </button>
            </div>

            <p className="font-sans text-sm text-[#D4D0C7] leading-relaxed max-w-md">
              Handcrafted archival wedding monographs and fine-art collector volumes crafted in Bangalore for discerning studios and couples worldwide.
            </p>

            {/* Private Viewing Invite Email Capture */}
            <form
              onSubmit={handlePrivateViewingSubmit}
              noValidate
              aria-label="Private Viewing Invite request"
              className="max-w-md space-y-2.5 pt-2"
            >
              <label
                htmlFor="private-viewing-email"
                className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[#C9A86A]"
              >
                Private Viewing Invite
              </label>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="private-viewing-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="studio@atelier.com"
                  aria-invalid={errorMessage ? "true" : undefined}
                  aria-describedby={errorMessage ? "private-viewing-error" : undefined}
                  className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-[2px] bg-[#121215] border border-border-glass-dark text-sm text-[#FAF9F6] placeholder:text-[#8E8A82] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A] focus:border-[#C9A86A]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[2px] bg-[#C9A86A] hover:bg-[#D8B779] text-[#09090B] border border-[#B89758]/40 font-sans text-xs uppercase tracking-[0.14em] font-semibold whitespace-nowrap disabled:opacity-50 transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                >
                  <span>{submitting ? "Sending..." : "Request Invite"}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {errorMessage && (
                <p
                  id="private-viewing-error"
                  role="alert"
                  className="font-sans text-xs text-status-danger-fg"
                >
                  {errorMessage}
                </p>
              )}

              {submittedEmail && (
                <p
                  role="status"
                  className="inline-flex items-center gap-1.5 font-sans text-xs text-status-success-fg"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Private viewing invite recorded for {submittedEmail}.</span>
                </p>
              )}
            </form>
          </div>

          {/* Sitemap Columns (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
            {SITEMAP_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C9A86A] mb-4">
                  {col.heading}
                </h3>
                <ul className="space-y-2.5 text-sm font-sans text-[#D4D0C7]">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="inline-flex items-center py-0.5 hover:text-[#FAF9F6] transition-colors rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Oversized Subtle Muted [ S | K ] Hairline Watermark */}
        <div
          aria-hidden="true"
          className="py-6 sm:py-10 flex items-center justify-center border-b border-[rgba(250,249,246,0.08)] select-none pointer-events-none overflow-hidden"
        >
          <div className="font-serif text-[clamp(3.25rem,11vw,8.5rem)] leading-none tracking-[0.22em] text-[rgba(250,249,246,0.06)] uppercase whitespace-nowrap">
            [ S <span className="font-mono font-light opacity-60">|</span> K ]
          </div>
        </div>

        {/* Bottom Legal & Contact Colophon */}
        <div className="pt-7 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#8E8A82]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1 tabular-nums">
            <span>&copy; {copyrightYear} Signature K Atelier. All rights reserved.</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span>Kammanahalli, Bangalore</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span>+91 7382268582</span>
          </div>

          <div className="font-serif text-base text-[#D4D0C7] tracking-wide">
            Founded by Kishore <span className="text-[#C9A86A] mx-1" aria-hidden="true">♡</span> Keerthi
          </div>

          <div className="flex items-center gap-5">
            <Link
              href="/policies"
              className="hover:text-[#FAF9F6] transition-colors rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              Policies
            </Link>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FAF9F6] transition-colors rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              Instagram
            </a>
            <a
              href="https://wa.me/917382268582"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#FAF9F6] transition-colors rounded-[2px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#C9A86A]"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
