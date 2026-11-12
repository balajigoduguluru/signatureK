"use client";

import { PortalNav } from "./shared";

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-brandBg text-brandDark font-sans">
      <PortalNav />
      <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
    </div>
  );
}
