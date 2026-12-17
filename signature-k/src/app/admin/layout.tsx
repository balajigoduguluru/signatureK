"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  FileText,
  Settings,
  ShieldAlert,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { PreferenceControls } from "@/components/PreferenceControls";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Orders Pipeline", href: "/admin/orders", icon: FolderKanban, badge: "Live" },
    { label: "Client Management", href: "/admin/customers", icon: Users },
    { label: "CMS & Portfolio", href: "/admin/cms", icon: FileText },
    { label: "Platform Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-surface-canvas flex font-sans text-ink-primary">
      {/* Sidebar Navigation Rail */}
      <aside
        className={`bg-surface-elevated border-r border-hairline flex flex-col sticky top-0 h-screen overflow-y-auto hidden md:flex transition-all duration-300 motion-reduce:transition-none z-30 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Brand header */}
        <div className="p-5 border-b border-hairline flex items-center justify-between gap-2">
          {!collapsed ? (
            <Link
              href="/"
              aria-label="Signature K — Studio OS Home"
              className="inline-block hover:opacity-85 transition-opacity focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature rounded-[2px]"
            >
              <span className="inline-flex items-center gap-2 px-2.5 py-1 border border-hairline-strong rounded-[2px] font-serif text-xs tracking-[0.22em] uppercase text-ink-primary mb-1.5">
                <span aria-hidden="true" className="text-accent-signature-text font-mono text-[11px]">[</span>
                <span>S</span>
                <span aria-hidden="true" className="h-3 w-px bg-current opacity-40" />
                <span>K</span>
                <span aria-hidden="true" className="text-accent-signature-text font-mono text-[11px]">]</span>
              </span>
              <span className="font-mono text-[9px] tracking-[0.22em] text-accent-signature-text uppercase block">
                Studio OS Atelier
              </span>
            </Link>
          ) : (
            <Link
              href="/"
              aria-label="Signature K — Studio OS Home"
              className="mx-auto inline-flex items-center px-2 py-1 border border-hairline-strong rounded-[2px] font-serif text-xs tracking-[0.16em] text-accent-signature-text focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              S|K
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-[2px] text-ink-muted hover:text-ink-primary hover:bg-surface-gallery transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Command Palette Trigger */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
            }}
            className={`w-full min-h-[40px] flex items-center gap-2 px-3 py-2 rounded-[2px] border border-hairline bg-surface-canvas text-xs text-ink-muted hover:text-ink-primary hover:border-hairline-strong transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
              collapsed ? "justify-center" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-accent-signature-text" />
              {!collapsed && <span className="text-[11px]">Command Palette</span>}
            </div>
            {!collapsed && (
              <kbd className="px-1.5 py-0.5 rounded-[2px] bg-surface-elevated border border-hairline font-mono text-[10px] text-ink-secondary">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 p-3 space-y-1 mt-2" aria-label="Studio OS navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-xs font-medium transition-all motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
                  isActive
                    ? "bg-accent-signature text-ink-on-accent font-semibold"
                    : "text-ink-secondary hover:bg-surface-gallery hover:text-ink-primary"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && (
                  <div className="flex-1 flex items-center justify-between">
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-[2px] ${
                          isActive
                            ? "bg-[#09090B]/15 text-[#09090B]"
                            : "bg-surface-canvas text-accent-signature-text border border-hairline"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom studio controls */}
        <div className="p-3 border-t border-hairline space-y-2">
          {!collapsed && (
            <div className="px-1 pb-1">
              <PreferenceControls compact />
            </div>
          )}
          <div
            className={`flex items-center gap-2.5 px-3 py-2 rounded-[2px] text-[11px] text-ink-muted bg-surface-canvas/50 border border-hairline ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-accent-signature-text flex-shrink-0" />
            {!collapsed && <span>Superadmin Session</span>}
          </div>
          <Link
            href="/"
            title="Exit Studio OS"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-[2px] text-xs text-status-danger-fg hover:bg-status-danger-bg transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-3.5 h-3.5 flex-shrink-0" />
            {!collapsed && <span>Exit Admin</span>}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden min-h-screen">
        {/* Sticky Mobile Glass Top Header */}
        <div className="md:hidden sticky top-0 z-[var(--z-sticky)] flex items-center justify-between px-4 py-3 bg-surface-glass-dark light:bg-surface-glass-light backdrop-blur-md border-b border-hairline">
          <Link
            href="/admin"
            aria-label="Signature K Studio OS"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-hairline-strong rounded-[2px] font-serif text-xs tracking-[0.2em] uppercase text-ink-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
          >
            <span aria-hidden="true" className="text-accent-signature-text font-mono">[</span>
            <span>S</span>
            <span aria-hidden="true" className="h-3 w-px bg-current opacity-40" />
            <span>K</span>
            <span aria-hidden="true" className="text-accent-signature-text font-mono">]</span>
          </Link>
          <div className="flex items-center gap-2">
            <PreferenceControls compact />
            <button
              type="button"
              aria-label="Open Command Palette (⌘K)"
              onClick={() => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
              }}
              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center p-1.5 rounded-[2px] border border-hairline text-ink-secondary hover:text-ink-primary cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
