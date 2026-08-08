"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";

const NAV = [
  { label: "home", href: "/" },
  { label: "about us", href: "/our-story" },
  { label: "albums", href: "/portfolio" },
  { label: "gallery", href: "/gallery" },
  { label: "services", href: "/services" },
  { label: "pricing", href: "/pricing" },
  { label: "blog", href: "/blog" },
  { label: "testimonials", href: "/testimonials" },
  { label: "contact", href: "/contact" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const height = scrolled ? "h-[68px]" : "h-[80px]";

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[var(--z-sticky)] transition-all duration-300 ${height} flex items-center ${
        scrolled
          ? "bg-background/90 backdrop-blur-md border-b border-border"
          : "bg-transparent"
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-between gap-6">
        {/* Left: Logo */}
        <Link href="/" aria-label="Signature K home" className="flex-shrink-0 hover:opacity-90 transition-opacity">
          <Logo light={!scrolled} />
        </Link>

        {/* Center: Desktop Nav */}
        <nav className="hidden lg:flex flex-1 items-center justify-center gap-8 xl:gap-10">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`label relative pb-1 transition-colors duration-150 ${
                  active ? "text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
                <span
                  className={`absolute left-0 -bottom-0.5 h-px bg-gold transition-all duration-300 ${
                    active ? "w-full" : "w-0"
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: CTA */}
        <div className="flex-shrink-0 flex items-center gap-4">
          <Link
            href="/upload"
            className="hidden md:inline-flex items-center justify-center rounded-sm bg-gold px-5 py-2.5 label text-on-primary transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            get started
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-sm text-foreground hover:text-gold transition-colors"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <div
        className={`lg:hidden fixed inset-x-0 top-[68px] bottom-0 z-[var(--z-overlay)] bg-background/95 backdrop-blur-md transition-all duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <nav className="flex h-full flex-col items-center justify-center gap-8">
          {NAV.map((item, i) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`text-xl font-display tracking-wide transition-all duration-300 ${
                  active ? "text-gold" : "text-foreground hover:text-gold"
                }`}
                style={{ transitionDelay: `${i * 40}ms` }}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/upload"
            onClick={() => setOpen(false)}
            className="mt-4 inline-flex items-center justify-center rounded-sm bg-gold px-6 py-3 label text-on-primary"
          >
            get started
          </Link>
        </nav>
      </div>
    </header>
  );
}