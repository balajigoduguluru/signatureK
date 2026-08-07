"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import Logo from "./Logo";
import { motion } from "framer-motion";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 h-[80px] flex items-center ${
        scrolled ? "bg-brandBg/90 backdrop-blur-md shadow-[0_4px_30px_rgba(0,0,0,0.5)] border-b border-brandBorder/20" : "bg-transparent"
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto px-6 md:px-12 flex items-center justify-between">
        
        {/* Left: Logo */}
        <Link href="/" className="hover:opacity-80 transition-opacity flex-shrink-0">
          <Logo light={true} />
        </Link>

        {/* Center: Desktop Nav */}
        <nav className={`hidden lg:flex flex-1 items-center justify-center gap-12 font-sans text-[11px] uppercase tracking-[0.15em] font-light transition-colors ${
          scrolled ? "text-brandDark" : "text-white/90"
        }`}>
          <Link href="/" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">home</Link>
          <Link href="/our-story" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">about us</Link>
          <Link href="/portfolio" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">albums</Link>
          <Link href="/gallery" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">gallery</Link>
          <Link href="/services" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">services</Link>
          <Link href="/pricing" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">pricing</Link>
          <Link href="/blog" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">blog</Link>
          <Link href="/testimonials" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">testimonials</Link>
          <Link href="/contact" className="hover:text-brandGold transition-colors border-b border-transparent hover:border-brandGold pb-1">contact</Link>
        </nav>

        {/* Right: CTA Buttons */}
        <div className="flex-shrink-0 flex items-center justify-end gap-6">
          {/* Socials (from reference) */}
          <div className="hidden md:flex gap-3 items-center mr-4">
            <div className="w-1.5 h-1.5 rounded-full bg-brandGold opacity-70"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-brandGold/40"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-brandGold/20"></div>
          </div>
          
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Link
              href="/upload"
              className="group relative flex transition-all duration-300 items-center justify-center"
            >
              <div className="absolute inset-0 bg-brandGold/20 rounded-full blur-md group-hover:bg-brandGold/40 transition-all duration-300" />
              <div className="relative px-6 py-2 rounded-full border border-brandGold/30 text-brandGold text-[10px] uppercase tracking-[0.2em] backdrop-blur-sm group-hover:border-brandGold transition-all">
                get started
              </div>
            </Link>
          </motion.div>
        </div>
      </div>
    </header>
  );
}
