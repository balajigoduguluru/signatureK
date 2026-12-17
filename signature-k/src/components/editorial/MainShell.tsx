"use client";

import React from "react";
import { usePathname } from "next/navigation";

export function MainShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHomeRoute = pathname === "/";

  return (
    <main className={`flex-grow overflow-x-clip ${isHomeRoute ? "" : "pt-[96px]"}`}>
      {children}
    </main>
  );
}
