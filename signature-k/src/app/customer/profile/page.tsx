"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, LayoutDashboard, Mail, ShoppingBag } from "lucide-react";
import { getCurrentUser } from "@/lib/api/customer";
import type { User as UserProfile } from "@/types/database";
import { ErrorState, LoadingState, formatDate } from "../shared";

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[0].charAt(0).toUpperCase() +
    parts[parts.length - 1].charAt(0).toUpperCase()
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 py-4 border-b border-brandBorder last:border-0">
      <dt className="font-sans text-sm text-brandMuted">{label}</dt>
      <dd className="font-sans text-sm text-brandDark break-all">{value}</dd>
    </div>
  );
}

export default function CustomerProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function loadProfile() {
      try {
        const profile = await getCurrentUser();
        setUser(profile);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load your profile."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadProfile();
  }, [reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  return (
    <>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="font-serif text-3xl md:text-4xl text-brandDark mb-2">
            Profile
          </h1>
          <p className="font-sans text-brandMuted">
            Your account details and preferences.
          </p>
        </div>

        {loading ? (
          <LoadingState message="Loading your profile…" />
        ) : error ? (
          <ErrorState message={error} onRetry={handleRetry} />
        ) : user ? (
          <>
            <div className="bg-brandSurface border border-brandBorder rounded-2xl p-8 mb-8">
              <div className="flex items-center gap-5 mb-8">
                <div className="w-16 h-16 rounded-full bg-brandGold text-black flex items-center justify-center font-serif text-2xl font-semibold shrink-0">
                  {initialsOf(user.name)}
                </div>
                <div>
                  <h2 className="font-serif text-2xl text-brandDark">
                    {user.name}
                  </h2>
                  <p className="font-sans text-sm text-brandMuted">
                    {user.email}
                  </p>
                </div>
              </div>

              <dl>
                <DetailRow label="Email" value={user.email} />
                <DetailRow label="Phone" value={user.phone ?? "Not provided"} />
                <DetailRow
                  label="Role"
                  value={user.role === "photographer" ? "Photographer" : user.role}
                />
                <DetailRow
                  label="Member since"
                  value={formatDate(user.created_at, { month: "long" })}
                />
                <DetailRow label="User ID" value={user.id} />
              </dl>
            </div>

            <div className="bg-brandSurface border border-brandBorder rounded-2xl p-6 flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-brandBg border border-brandBorder flex items-center justify-center text-brandGold shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg text-brandDark mb-1">
                  Profile editing coming soon
                </h3>
                <p className="font-sans text-sm text-brandMuted">
                  Updating your name, phone number and profile photo is not
                  available yet. To make any changes, please contact the
                  Signature K studio.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/customer/orders"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-brandGold text-black font-sans text-sm font-semibold hover:bg-brandGoldHover transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                View my orders
              </Link>
              <Link
                href="/customer/notifications"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-brandBorder text-brandDark font-sans text-sm font-medium hover:border-brandGold hover:text-brandGold transition-colors"
              >
                <Bell className="w-4 h-4" />
                Notifications
              </Link>
              <Link
                href="/customer/dashboard"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-brandBorder text-brandDark font-sans text-sm font-medium hover:border-brandGold hover:text-brandGold transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                Dashboard
              </Link>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
