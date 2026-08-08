"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, FolderKanban, FileText, Settings, ShieldAlert, LogOut } from "lucide-react";
import Logo from "@/components/Logo";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  const navItems = [
    { label: "Dashboard", href: "/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: "Orders Pipeline", href: "/admin/orders", icon: <FolderKanban className="w-4 h-4" /> },
    { label: "Client Management", href: "/admin/customers", icon: <Users className="w-4 h-4" /> },
    { label: "CMS & Portfolio", href: "/admin/cms", icon: <FileText className="w-4 h-4" /> },
    { label: "Platform Settings", href: "/admin/settings", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-brandBg flex font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 bg-brandDark border-r border-brandDark flex flex-col sticky top-0 h-screen overflow-y-auto hidden md:flex text-brandSurface">
        
        <div className="p-8 border-b border-brandSurface/10">
          <Link href="/" className="inline-block hover:opacity-80 transition-opacity">
            <Logo light className="mb-2" />
            <span className="font-sans text-[0.6rem] tracking-[0.2em] text-brandMuted uppercase mt-2 block">
              Admin Command
            </span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            // Precise active state logic: exact match for /admin, prefix match for others
            const isActive = item.href === "/admin" 
              ? pathname === "/admin" 
              : pathname.startsWith(item.href);
              
            return (
              <Link 
                key={item.label}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-brandGold text-brandDark" 
                    : "text-brandSurface/70 hover:bg-white/5 hover:text-brandGold"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-brandSurface/10 space-y-2">
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-medium text-brandSurface/50">
            <ShieldAlert className="w-4 h-4 text-brandGold" />
            Superadmin Access
          </div>
          <Link href="/" className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-white/5 transition-colors">
            <LogOut className="w-4 h-4" />
            Exit Admin
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden pt-0 md:pt-0">
        {children}
      </main>

    </div>
  );
}
