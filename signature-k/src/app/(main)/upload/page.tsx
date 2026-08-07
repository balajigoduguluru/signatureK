"use client";

import React, { useState, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cloud, CheckCircle, Loader2, Link as LinkIcon, User, Mail, AlertCircle } from "lucide-react";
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
        // Otherwise the design tier defaults to "standard" and we'd fabricate a config the
        // guest never saw or chose.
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
    <div className="min-h-screen bg-brandBg pt-24 pb-32 px-6">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">
            {authStatus === "authenticated" ? "Start an Order" : "Request a Quote"}
          </h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            {authStatus === "authenticated"
              ? "Configure your album and submit your images. We'll confirm your order and begin design."
              : "Share your Google Drive link and our studio will prepare a quotation for you."}
          </p>
        </div>

        {/* Auth-aware flow banner */}
        {authStatus !== "loading" && (
          <div className="max-w-3xl mx-auto mb-10">
            <div className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-4 ${authStatus === "authenticated" ? "border-brandGold/30 bg-brandGold/5" : "border-brandBorder bg-brandSurface"}`}>
              <p className="font-sans text-sm text-brandMuted">
                {authStatus === "authenticated"
                  ? "You're signed in — this will create an order."
                  : "Not signed in — this will be sent as a quote request."}
              </p>
              <Link
                href={authStatus === "authenticated" ? "/pricing" : "/portal/login"}
                className="shrink-0 text-brandGold hover:text-brandGoldHover font-sans text-xs uppercase tracking-widest font-semibold transition-colors"
              >
                {authStatus === "authenticated" ? "Just requesting a quote?" : "Sign in to start an order"}
              </Link>
            </div>
          </div>
        )}

        {/* Upload Form */}
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 md:p-12 shadow-2xl shadow-brandDark/5 relative overflow-hidden">

          <AnimatePresence mode="wait">
            {!success ? (
              <motion.form
                key="upload-form"
                onSubmit={handleSubmit}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {error && (
                  <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-sans">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {authStatus !== "authenticated" && (
                  <div className="space-y-2">
                    <label htmlFor="name" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                      Your Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brandMuted" />
                      <input
                        type="text"
                        id="name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 pl-12 pr-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="e.g. Jane Doe"
                      />
                    </div>
                  </div>
                )}

                {authStatus !== "authenticated" && (
                  <div className="space-y-2">
                    <label htmlFor="email" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                      Email <span className="font-normal normal-case text-brandMuted">(optional)</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brandMuted" />
                      <input
                        type="email"
                        id="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 pl-12 pr-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>
                )}

                {(authStatus === "authenticated" || (authStatus === "guest" && prefillFromPricing)) && (
                  <fieldset className="space-y-6 border border-brandBorder rounded-2xl p-6 bg-brandBg/40">
                    <legend className="sr-only">Album Configuration</legend>
                    <p className="text-xs text-brandMuted font-sans -mb-2">
                      {authStatus === "authenticated"
                        ? "Complete the album configuration so your order can be created with the right options."
                        : "Pre-filled from the pricing page — adjust as needed for your quote."}
                    </p>

                    <div className="space-y-2">
                      <label htmlFor="designTier" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                        Design Tier
                      </label>
                      <select
                        id="designTier"
                        value={designTier}
                        onChange={(e) => setDesignTier(e.target.value as DesignTier)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 px-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors"
                      >
                        <option value="basic">Basic</option>
                        <option value="standard">Standard</option>
                        <option value="premium">Premium</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="printCollection" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                        Print Collection
                      </label>
                      <input
                        type="text"
                        id="printCollection"
                        required={authStatus === "authenticated"}
                        value={printCollection}
                        onChange={(e) => setPrintCollection(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 px-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="e.g. Classic / Elegance / Luxe"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="finish" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                        Finish
                      </label>
                      <input
                        type="text"
                        id="finish"
                        required={authStatus === "authenticated"}
                        value={finish}
                        onChange={(e) => setFinish(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 px-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="e.g. Matte / Glossy / Satin"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="sizeTier" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                        Album Size
                      </label>
                      <input
                        type="text"
                        id="sizeTier"
                        required={authStatus === "authenticated"}
                        value={sizeTier}
                        onChange={(e) => setSizeTier(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 px-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="e.g. 12x18 / 12x36"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor="sheetCount" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                        Sheet Count (Spreads)
                      </label>
                      <input
                        type="number"
                        id="sheetCount"
                        required={authStatus === "authenticated"}
                        min={1}
                        value={sheetCount}
                        onChange={(e) => setSheetCount(e.target.value)}
                        className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 px-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                        placeholder="e.g. 30"
                      />
                    </div>
                  </fieldset>
                )}

                <div className="space-y-2">
                  <label htmlFor="driveLink" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                    Google Drive Link
                  </label>
                  <div className="relative">
                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brandMuted" />
                    <input
                      type="url"
                      id="driveLink"
                      required
                      value={driveLink}
                      onChange={(e) => setDriveLink(e.target.value)}
                      className="w-full bg-brandBg border border-brandBorder rounded-xl py-4 pl-12 pr-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50"
                      placeholder="https://drive.google.com/drive/folders/..."
                    />
                  </div>
                  <p className="text-xs text-brandMuted font-sans">Must contain High-Res JPEGs or RAW files.</p>
                </div>

                {authStatus !== "authenticated" && (
                  <div className="space-y-2">
                    <label htmlFor="notes" className="block text-sm font-sans font-bold tracking-widest uppercase text-brandDark">
                      Additional Instructions
                    </label>
                    <textarea
                      id="notes"
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full bg-brandBg border border-brandBorder rounded-xl p-4 text-brandDark font-sans focus:outline-none focus:border-brandGold transition-colors placeholder:text-brandMuted/50 resize-none"
                      placeholder="Any specific editing style, album layout preferences, or rush requirements?"
                    />
                  </div>
                )}

                <div className="pt-6 border-t border-brandBorder">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-brandDark text-brandSurface font-sans text-sm font-bold tracking-widest uppercase rounded-xl hover:bg-brandGold transition-colors disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Submitting Project...</>
                    ) : (
                      <><Cloud className="w-5 h-5" /> Submit Google Drive Link</>
                    )}
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-16"
              >
                <div className="w-24 h-24 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-8">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h2 className="font-serif text-4xl text-brandDark mb-4">Project Submitted!</h2>
                <p className="font-sans text-brandMuted text-lg font-light max-w-md mx-auto mb-10">
                  Your Google Drive link has been securely received by our editing team. We will review the assets and begin design shortly.
                </p>
                <button
                  onClick={resetForm}
                  className="px-8 py-3 bg-brandBg border border-brandBorder text-brandDark font-sans text-sm font-bold tracking-widest uppercase rounded-full hover:border-brandGold transition-colors"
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
