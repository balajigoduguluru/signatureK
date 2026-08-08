"use client";

import React from "react";
import { motion } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import Image from "next/image";

export default function OurStoryPage() {
  return (
    <div className="min-h-screen bg-brandBg w-full selection:bg-brandGold selection:text-white pt-32 pb-40 px-6">
      <div className="max-w-6xl mx-auto">
        
        <header className="mb-24 md:mb-32 text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <span className="inline-block text-brandGold font-sans tracking-[0.3em] text-[0.65rem] sm:text-xs font-semibold uppercase mb-6">
              Our Story
            </span>
          </motion.div>
          <h1 className="text-5xl md:text-7xl font-serif text-brandDark leading-[1.1] tracking-tight mb-8">
            <FadeInText text="Founded in Love," />
            <FadeInText text="Crafted with Passion." />
          </h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="font-sans text-brandMuted text-lg leading-relaxed font-light mx-auto max-w-2xl"
          >
            Signature K was born from a shared vision to elevate the art of preserving memories. We believe that a photograph is only truly finished when it becomes a tangible, luxurious heirloom.
          </motion.p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-24 items-center mb-32">
          <motion.div 
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1 }}
          >
            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden shadow-2xl">
              <Image 
                src="https://images.unsplash.com/photo-1532453288672-3a27e9be9efd?q=80&w=1200" 
                alt="Our Process" 
                fill 
                className="object-cover" 
              />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.2 }}
            className="flex flex-col justify-center"
          >
            <h2 className="font-serif text-4xl text-brandDark mb-8 leading-snug">The Visionaries Behind the Craft</h2>
            <div className="space-y-6 font-sans text-brandMuted text-base font-light leading-relaxed">
              <p>
                <span className="font-serif text-lg text-brandDark">Founded by Kishore and Keerthi</span>, Signature K is more than just a printing studio—it is a sanctuary for photographers who demand perfection.
              </p>
              <p>
                Our journey began when we realized there was a gap between the breathtaking images captured by photographers and the quality of the albums used to present them. We set out to bridge that gap by sourcing the finest Italian leathers, archival fine art papers, and investing in world-class HP Indigo technology.
              </p>
              <p>
                Every album that leaves our studio in Bangalore is meticulously inspected, hand-bound by artisans, and infused with the same love and dedication you put into capturing the moment.
              </p>
            </div>
            
            <div className="mt-12 pt-12 border-t border-brandBorder/50">
              <span className="text-[0.65rem] uppercase tracking-[0.3em] text-brandMuted/80 font-medium block mb-2">Founders</span> 
              <span className="font-serif text-3xl tracking-wide text-brandDark">
                Kishore <span className="text-brandGold text-lg font-sans mx-2 inline-block -translate-y-1">♡</span> Keerthi
              </span>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
