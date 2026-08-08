"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

export default function Home() {
  return (
    <div className="relative min-h-[90vh] flex items-center overflow-hidden bg-brandBg">
      {/* Background Radial Glows */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-radial-glow -translate-y-1/2 translate-x-1/3 opacity-50 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-radial-glow translate-y-1/3 -translate-x-1/4 opacity-30 pointer-events-none" />

      {/* Decorative Constellation / Thin Lines SVG */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20">
        <svg width="100%" height="100%" viewBox="0 0 1440 900" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
          <circle cx="950" cy="450" r="350" stroke="var(--color-brandGold)" strokeWidth="0.5" strokeDasharray="4 8" />
          <path d="M 200 600 L 400 400 L 900 650" stroke="var(--color-brandGold)" strokeWidth="0.5" />
          <circle cx="200" cy="600" r="3" fill="var(--color-brandGold)" />
          <circle cx="400" cy="400" r="4" fill="var(--color-brandGold)" />
          <circle cx="900" cy="650" r="2" fill="var(--color-brandGold)" />
        </svg>
      </div>

      {/* Left Navigation Dots (Decorative) */}
      <div className="absolute left-12 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-10 hidden lg:flex">
        {[...Array(5)].map((_, i) => (
          <div 
            key={i} 
            className={`w-1.5 h-1.5 rounded-full ${i === 1 ? 'bg-brandGold shadow-[0_0_8px_rgba(228,199,159,0.8)]' : 'bg-brandBorder'}`}
          />
        ))}
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Left Content Column */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-xl pl-0 lg:pl-12"
          >
            <h1 className="text-5xl md:text-7xl font-sans font-light tracking-[0.1em] text-white leading-tight mb-8">
              Signature <br />
              <span className="font-serif italic text-brandGold tracking-normal">K</span>
            </h1>
            
            <p className="text-brandMuted text-sm md:text-base leading-loose mb-10 max-w-md font-light tracking-wide">
              Offering a range of bespoke luxury album designs and premium printing services for wedding photographers. We craft tangible memories with unparalleled elegance.
            </p>

            <Link href="/pricing" className="group inline-flex items-center justify-center">
              <div className="relative">
                {/* Glow Effect */}
                <div className="absolute inset-0 bg-brandGold/20 rounded-full blur-md group-hover:bg-brandGold/30 transition-all duration-300" />
                
                {/* Button Body */}
                <button className="relative px-8 py-3 rounded-full border border-brandGold/40 text-brandGold text-xs uppercase tracking-[0.2em] font-medium backdrop-blur-sm transition-all duration-300 group-hover:border-brandGold group-hover:bg-brandGold/10">
                  go to the store
                </button>
              </div>
            </Link>
          </motion.div>

          {/* Right Image Column (Circular Mask) */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
            className="relative flex justify-center lg:justify-end"
          >
            <div className="relative w-[300px] h-[300px] md:w-[450px] md:h-[450px] lg:w-[500px] lg:h-[500px]">
              {/* Outer Decorative Ring */}
              <div className="absolute inset-[-20px] rounded-full border border-brandGold/10 animate-[spin_60s_linear_infinite]" />
              
              {/* Image Container with Circular Mask */}
              <div className="relative w-full h-full rounded-full overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                <Image
                  src="/luxury_album_dark.png"
                  alt="Luxury Wedding Album"
                  fill
                  sizes="(min-width: 1024px) 500px, (min-width: 768px) 450px, 300px"
                  className="object-cover object-center hover:scale-105 transition-transform duration-1000 ease-out"
                  priority
                />
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </div>
  );
}
