"use client";

import React from "react";
import { motion } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import Image from "next/image";

const SERVICES = [
  {
    title: "Premium Album Design",
    desc: "Every album tells a unique story. We meticulously craft editorial-style layouts that enhance the emotional narrative of your photographs, ensuring a seamless visual journey from cover to cover.",
    img: "https://images.unsplash.com/photo-1544626046-63e261f2f814?q=80&w=1200"
  },
  {
    title: "All Types of Photo Editing",
    desc: "From basic culling to comprehensive aesthetic edits, our dedicated editing suite can process your raw files into finished, breathtaking galleries.",
    img: "https://images.unsplash.com/photo-1554046920-90dcac824b20?q=80&w=1200"
  },
  {
    title: "Advanced Photo Manipulation",
    desc: "We perform complex object removals, background replacements, and scene composites to ensure every frame is picture-perfect without distraction.",
    img: "https://images.unsplash.com/photo-1616423640778-28d1b53229bd?q=80&w=1200"
  },
  {
    title: "Professional Color Grading",
    desc: "Achieve the exact cinematic look or true-to-life vibrancy you desire. Our specialized grading workflow ensures consistent, beautiful colors across thousands of images.",
    img: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=1200"
  },
  {
    title: "Skin Retouching & Image Enhancement",
    desc: "High-end portrait retouching that retains natural skin textures while removing blemishes and evening out skin tones for a flawless finish.",
    img: "https://images.unsplash.com/photo-1611042553365-9b101441c135?q=80&w=1200"
  },
  {
    title: "Album Printing & Binding",
    desc: "Using industry-leading HP Indigo and state-of-the-art technologies, we print on the finest archival papers and bind them in luxurious covers.",
    img: "https://images.unsplash.com/photo-1628151015968-3a4429e9ef04?q=80&w=1200"
  },
  {
    title: "Graphic Design Services",
    desc: "Custom monograms, beautiful typography overlays, and complete branding elements designed specifically for your premium photography business.",
    img: "https://images.unsplash.com/photo-1561070791-2526d30994b5?q=80&w=1200"
  },
  {
    title: "Album PSD & Design Resources",
    desc: "Purchase access to our premium, fully-layered PSD album templates and assets, giving you the power to craft our signature look in-house.",
    img: "https://images.unsplash.com/photo-1542831371-29b0f74f9713?q=80&w=1200"
  }
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-brandBg w-full selection:bg-brandGold selection:text-white pt-32 pb-40 px-6">
      <div className="max-w-6xl mx-auto">
        
        <header className="mb-24 md:mb-40 text-center max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <span className="inline-block text-brandGold font-sans tracking-[0.3em] text-[0.65rem] sm:text-xs font-semibold uppercase mb-6">
              Our Expertise
            </span>
          </motion.div>
          <h1 className="text-5xl md:text-7xl font-serif text-brandDark leading-[1.1] tracking-tight mb-8">
            <FadeInText text="Craftsmanship" />
            <FadeInText text="Elevated." />
          </h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="font-sans text-brandMuted text-lg leading-relaxed font-light mx-auto"
          >
            We blend traditional artisanal bookbinding with cutting-edge printing technology to create heirlooms worthy of your greatest memories.
          </motion.p>
        </header>

        <div className="space-y-32 md:space-y-48">
          {SERVICES.map((service, idx) => (
            <div key={idx} className={`flex flex-col md:flex-row gap-12 md:gap-24 items-center ${idx % 2 !== 0 ? 'md:flex-row-reverse' : ''}`}>
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
                className="w-full md:w-1/2"
              >
                <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden shadow-2xl">
                  <Image src={service.img} alt={service.title} fill className="object-cover" />
                </div>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, x: idx % 2 === 0 ? 50 : -50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="w-full md:w-1/2"
              >
                <span className="text-brandGold font-sans text-xs font-bold tracking-widest uppercase mb-4 block">0{idx + 1}</span>
                <h2 className="font-serif text-4xl md:text-5xl text-brandDark mb-6">{service.title}</h2>
                <p className="font-sans text-brandMuted text-lg leading-relaxed font-light">
                  {service.desc}
                </p>
              </motion.div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
