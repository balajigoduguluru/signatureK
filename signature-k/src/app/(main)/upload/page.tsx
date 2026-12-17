"use client";

import React, { useState, useEffect, Suspense, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cloud,
  CheckCircle,
  Loader2,
  Link as LinkIcon,
  User,
  Mail,
  AlertCircle,
  ShieldCheck,
  Check,
  Info,
} from "lucide-react";
import { submitEnquiry } from "@/lib/api/enquiries";
import type { DesignTier } from "@/types/enums";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type AuthStatus = "loading" | "authenticated" | "guest";

function UploadPage() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // Lead / enquiry fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [driveLink, setDriveLink] = useState("");
  const [notes, setNotes] = useState("");

  // Order configuration fields (only required for authenticated order creation)
  const searchParams = useSearchParams();
  const initialTier = searchParams.get("tier");
  const initialCollection = searchParams.get("collection");
  const initialFinish = searchParams.get("finish");
  const initialSize = searchParams.get("size");
  const initialSheets = searchParams.get("sheets");
  // True when the visitor arrived from the pricing configurator (config pre-filled).
  const prefillFromPricing =
    initialTier !== null ||
    initialCollection !== null ||
    initialFinish !== null ||
    initialSize !== null ||
    initialSheets !== null;

  const [designTier, setDesignTier] = useState<DesignTier>(
    initialTier === "basic" || initialTier === "standard" || initialTier === "premium"
      ? (initialTier as DesignTier)
      : "standard",
  );
  const [printCollection, setPrintCollection] = useState(initialCollection ?? "");
  const [finish, setFinish] = useState(initialFinish ?? "");
  const [sizeTier, setSizeTier] = useState(initialSize ?? "");
  const [sheetCount, setSheetCount] = useState(
    initialSheets && Number.isInteger(Number(initialSheets)) ? String(initialSheets) : "30",
  );

  // Link format check
  const isDriveFormatValid = useMemo(() => {
    if (!driveLink.trim()) return null;
    return /^https:\/\/(drive|docs)\.google\.com\/(drive\/(?:u\/\d+\/)?folders\/|file\/d\/|open\?id=)/i.test(
      driveLink.trim()
    );
  }, [driveLink]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { success?: boolean; data?: { user?: { name?: string; email?: string } } } | null) => {
        if (!active) return;
        if (body?.success && body.data?.user) {
          setAuthStatus("authenticated");
          if (body.data.user.name) setName(body.data.user.name);
          if (body.data.user.email) setEmail(body.data.user.email);
        } else {
          setAuthStatus("guest");
        }
      })
      .catch(() => {
        if (active) setAuthStatus("guest");
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setSuccess(false);
    setError("");
    setName("");
    setEmail("");
    setDriveLink("");
    setNotes("");
    setDesignTier("standard");
    setPrintCollection("");
    setFinish("");
    setSizeTier("");
    setSheetCount("30");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const isAuthed = authStatus === "authenticated";

      if (isAuthed) {
        // Authenticated photographer → create a real order.
        const sheetCountNum = Number(sheetCount);
        if (!Number.isInteger(sheetCountNum) || sheetCountNum <= 0) {
          throw new Error("Sheet count must be a positive number.");
        }

        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            design_tier: designTier,
            print_collection: printCollection.trim(),
            finish: finish.trim(),
            size_tier: sizeTier.trim(),
            sheet_count: sheetCountNum,
            drive_link: driveLink.trim(),
          }),
        });
        const body = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
        if (!res.ok || !body?.success) {
          throw new Error(body?.error || "Failed to create your order. Please try again.");
        }
      } else {
        // Guest → capture as an enquiry / lead so the business still receives the submission.
        if (!name.trim()) throw new Error("Please enter your name.");
        if (!driveLink.trim()) throw new Error("Please enter your Google Drive link.");

        // Only include config in the guest message when it actually came from the pricing pre-fill.
        const configLine = prefillFromPricing
          ? [designTier, printCollection, finish, sizeTier].map((v) => v.trim()).filter(Boolean).join(" / ")
          : "";
        const message = [
          `Drive link: ${driveLink.trim()}`,
          configLine ? `Configuration: ${configLine} (${sheetCount} sheets)` : null,
          notes.trim() ? `Notes: ${notes.trim()}` : null,
        ]
          .filter(Boolean)
          .join("\n");

        await submitEnquiry({
          name: name.trim(),
          email: email.trim() || undefined,
          message,
          source: "website",
        });
      }

      setSuccess(true);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas pt-28 pb-36 px-4 sm:px-6 md:px-10">
      <div className="max-w-4xl mx-auto">

        {/* Editorial Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="w-5 h-px bg-accent-signature" />
            <span className="text-[11px] uppercase tracking-[0.2em] font-medium text-accent-signature">
              Studio Intake & Asset Custody
            </span>
            <span className="w-5 h-px bg-accent-signature" />
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-ink-primary mb-4 tracking-tight">
            {authStatus === "authenticated" ? "Start an Atelier Order" : "Project Intake & Quotation"}
          </h1>
          <p className="font-sans text-ink-muted text-base sm:text-lg leading-relaxed font-light max-w-xl mx-auto">
            {authStatus === "authenticated"
              ? "Submit your album specifications and image assets. Our master binders will verify the plates and begin layout."
              : "Share your album preferences and Google Drive folder. Our atelier will prepare an itemized quote within 24 hours."}
          </p>
        </div>

        {/* Auth-aware status banner */}
        {authStatus !== "loading" && (
          <div className="mb-8">
            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border px-5 py-3.5 text-xs ${
                authStatus === "authenticated"
                  ? "border-accent-signature/30 bg-accent-signature/5 text-ink-primary"
                  : "border-hairline bg-surface-elevated text-ink-secondary"
              }`}
            >
              <p className="font-sans text-sm text-brandMuted">
                {authStatus === "authenticated"
                  ? "You're signed in — this will create an order."
                  : "Not signed in — this will be sent as a quote request."}
              </p>
              <Link
                href={authStatus === "authenticated" ? "/pricing" : "/portal/login"}
                className="shrink-0 text-accent-signature hover:text-accent-signature-hover font-sans text-xs uppercase tracking-widest font-semibold transition-colors"
              >
                {authStatus === "authenticated" ? "Just requesting a quote?" : "Sign in to start an order"}
              </Link>
            </div>
          </div>
        )}

        {/* 3-Step Reassuring Visual Stepper */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
          <div className="p-3.5 rounded-lg bg-surface-elevated border border-hairline flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-accent-signature/20 text-accent-signature text-xs font-mono flex items-center justify-center font-bold flex-shrink-0">
              1
            </div>
            <div>
              <div className="text-xs font-medium text-ink-primary">Specifications</div>
              <div className="text-[11px] text-ink-muted">Format, tier & paper</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-surface-elevated border border-hairline flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-accent-signature/20 text-accent-signature text-xs font-mono flex items-center justify-center font-bold flex-shrink-0">
              2
            </div>
            <div>
              <div className="text-xs font-medium text-ink-primary">Drive Verification</div>
              <div className="text-[11px] text-ink-muted">Assets & permissions</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-surface-elevated border border-hairline flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-accent-signature/20 text-accent-signature text-xs font-mono flex items-center justify-center font-bold flex-shrink-0">
              3
            </div>
            <div>
              <div className="text-xs font-medium text-ink-primary">Studio Review</div>
              <div className="text-[11px] text-ink-muted">Itemized confirmation</div>
            </div>
          </div>
        </div>

        {/* Main Intake Form Container */}
        <div className="bg-surface-elevated border border-hairline rounded-xl p-6 sm:p-10 shadow-monograph relative overflow-hidden">

          <AnimatePresence mode="wait">
            {!success ? (
              <motion.form
                key="upload-form"
                onSubmit={handleSubmit}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {error && (
                  <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg px-4 py-3 text-sm font-sans">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Contact Fields for Guest Lead Capture */}
                {authStatus !== "authenticated" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="name" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                        Your Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                        <input
                          type="text"
                          id="name"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-surface-canvas border border-hairline rounded px-4 py-3 pl-10 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50"
                          placeholder="e.g. Jane Doe"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="email" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                        Email Address <span className="font-normal normal-case text-ink-faint">(for quotation receipt)</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                        <input
                          type="email"
                          id="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-surface-canvas border border-hairline rounded px-4 py-3 pl-10 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50"
                          placeholder="photographer@studio.com"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Pre-filled / Editable Album Specs */}
                {(authStatus === "authenticated" || (authStatus === "guest" && prefillFromPricing)) && (
                  <fieldset className="space-y-4 border border-hairline rounded-lg p-5 sm:p-6 bg-surface-canvas/50">
                    <legend className="px-2 text-xs font-serif text-accent-signature tracking-wider uppercase">
                      Album Specifications
                    </legend>
                    <p className="text-xs text-ink-muted font-sans -mt-1">
                      {authStatus === "authenticated"
                        ? "Confirm your album specifications so our atelier can queue the materials."
                        : "Pre-filled from the pricing configurator — adjust as needed for your quote."}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label htmlFor="designTier" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                          Design Tier
                        </label>
                        <select
                          id="designTier"
                          value={designTier}
                          onChange={(e) => setDesignTier(e.target.value as DesignTier)}
                          className="w-full bg-surface-elevated border border-hairline rounded px-3.5 py-2.5 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors"
                        >
                          <option value="basic">Basic Layout</option>
                          <option value="standard">Standard Atelier</option>
                          <option value="premium">Premium Curated</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="printCollection" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                          Print Collection
                        </label>
                        <input
                          type="text"
                          id="printCollection"
                          required={authStatus === "authenticated"}
                          value={printCollection}
                          onChange={(e) => setPrintCollection(e.target.value)}
                          className="w-full bg-surface-elevated border border-hairline rounded px-3.5 py-2.5 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50"
                          placeholder="e.g. Classic / Elegance / Luxe"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="finish" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                          Finish / Cover Material
                        </label>
                        <input
                          type="text"
                          id="finish"
                          required={authStatus === "authenticated"}
                          value={finish}
                          onChange={(e) => setFinish(e.target.value)}
                          className="w-full bg-surface-elevated border border-hairline rounded px-3.5 py-2.5 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50"
                          placeholder="e.g. Leather / Silk / Linen"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="sizeTier" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                          Album Format Size
                        </label>
                        <input
                          type="text"
                          id="sizeTier"
                          required={authStatus === "authenticated"}
                          value={sizeTier}
                          onChange={(e) => setSizeTier(e.target.value)}
                          className="w-full bg-surface-elevated border border-hairline rounded px-3.5 py-2.5 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50"
                          placeholder="e.g. 10x10 / 12x18 / 12x36"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sheetCount" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                        Sheet Count (Spreads)
                      </label>
                      <input
                        type="number"
                        id="sheetCount"
                        required={authStatus === "authenticated"}
                        min={1}
                        value={sheetCount}
                        onChange={(e) => setSheetCount(e.target.value)}
                        className="w-full bg-surface-elevated border border-hairline rounded px-3.5 py-2.5 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50 tabular-nums"
                        placeholder="e.g. 30"
                      />
                    </div>
                  </fieldset>
                )}

                {/* Google Drive Link & Interactive Checker Card */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="driveLink" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                      Google Drive Asset Folder
                    </label>
                    <span className="text-[11px] text-accent-signature">High-Res RAW / TIFF / JPEGs</span>
                  </div>

                  <div className="relative">
                    <LinkIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                    <input
                      type="url"
                      id="driveLink"
                      required
                      value={driveLink}
                      onChange={(e) => setDriveLink(e.target.value)}
                      className={`w-full bg-surface-canvas border rounded px-4 py-3.5 pl-10 text-ink-primary font-sans text-sm focus:outline-none transition-colors placeholder:text-ink-muted/50 ${
                        isDriveFormatValid === true
                          ? "border-emerald-500/50 focus:border-emerald-500"
                          : isDriveFormatValid === false
                          ? "border-amber-500/50 focus:border-amber-500"
                          : "border-hairline focus:border-accent-signature"
                      }`}
                      placeholder="https://drive.google.com/drive/folders/..."
                    />
                  </div>

                  {/* Interactive Permissions Helper Card */}
                  <div className="p-4 rounded-lg bg-surface-canvas border border-hairline text-xs space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-accent-signature mt-0.5 flex-shrink-0" />
                      <div className="space-y-1">
                        <div className="font-medium text-ink-primary">
                          Folder Sharing Requirement: <span className="text-accent-signature">&ldquo;Anyone with the link can view&rdquo;</span>
                        </div>
                        <p className="text-[11px] text-ink-muted leading-relaxed">
                          In Google Drive, click Share → General Access → select &ldquo;Anyone with the link&rdquo; (Viewer). This prevents permission delays when our lead bookbinders inspect your spreads.
                        </p>
                      </div>
                    </div>

                    {isDriveFormatValid === true && (
                      <div className="pt-2 border-t border-hairline flex items-center gap-2 text-emerald-400 text-[11px]">
                        <Check className="w-3.5 h-3.5" />
                        <span>Valid Google Drive folder link format detected.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Notes */}
                {authStatus !== "authenticated" && (
                  <div className="space-y-1.5">
                    <label htmlFor="notes" className="block text-xs font-sans font-medium tracking-wider uppercase text-ink-secondary">
                      Atelier Notes & Instructions <span className="font-normal normal-case text-ink-faint">(optional)</span>
                    </label>
                    <textarea
                      id="notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full bg-surface-canvas border border-hairline rounded p-3 text-ink-primary font-sans text-sm focus:outline-none focus:border-accent-signature transition-colors placeholder:text-ink-muted/50 resize-none"
                      placeholder="Specific toning instructions, cover debossing text, wedding date, or deadline requirements..."
                    />
                  </div>
                )}

                {/* 30-Day Protected Data Privacy Notice */}
                <div className="p-4 rounded-lg bg-surface-canvas/80 border border-hairline flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-accent-signature mt-0.5 flex-shrink-0" />
                  <div className="text-xs space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink-primary">30-Day Working Asset Custody Policy</span>
                      <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-surface-elevated border border-hairline text-accent-signature">
                        Automated Purge
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      Client RAW files and master spreads are retained in our secure working drive for exactly 30 days following project sign-off, after which they are permanently purged. Final print-ready vectors and financial accounting receipts remain archived indefinitely.
                    </p>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-4 border-t border-hairline">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-accent-signature hover:bg-accent-signature-hover text-surface-canvas font-sans text-xs font-medium tracking-[0.16em] uppercase rounded-sm transition-all shadow-plate hover:-translate-y-0.5 disabled:opacity-50 flex items-center justify-center gap-3 cursor-pointer"
                  >
                    {loading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Submitting Project...</>
                    ) : (
                      <><Cloud className="w-4 h-4" /> Submit Google Drive Link</>
                    )}
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-12 px-4"
              >
                <div className="w-16 h-16 bg-accent-signature/15 border border-accent-signature/30 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-accent-signature" />
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl text-ink-primary mb-3">Project Submitted!</h2>
                <p className="font-sans text-ink-muted text-base font-light max-w-md mx-auto mb-8 leading-relaxed">
                  Your Google Drive link has been securely received by our studio atelier. Our colorists and bookbinders will review the assets and prepare your project docket.
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2.5 bg-surface-canvas border border-hairline hover:border-accent-signature text-ink-primary font-sans text-xs tracking-wider uppercase rounded-sm transition-colors cursor-pointer"
                >
                  Submit Another Link
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}

export default function UploadPageSuspenseWrapper() {
  return (
    <Suspense fallback={null}>
      <UploadPage />
    </Suspense>
  );
}
