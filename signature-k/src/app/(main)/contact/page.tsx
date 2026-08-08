"use client";

import React from "react";
import { motion } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import { ContactForm } from "@/components/ContactForm";

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-brandBg w-full selection:bg-brandGold selection:text-white pt-32 pb-40 px-6">
      <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-20">
        
        {/* Left Side: Text & Info */}
        <div className="w-full lg:w-1/2">
          <header className="mb-16">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1 }}
            >
              <span className="inline-block text-brandGold font-sans tracking-[0.3em] text-[0.65rem] sm:text-xs font-semibold uppercase mb-6">
                Get in Touch
              </span>
            </motion.div>
            <h1 className="text-5xl md:text-7xl font-serif text-brandDark leading-[1.1] tracking-tight mb-8">
              <FadeInText text="Let's Create" />
              <FadeInText text="Together." />
            </h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="font-sans text-brandMuted text-lg leading-relaxed font-light"
            >
              Whether you are ready to start a new project or simply have a question about our collections, we would love to hear from you.
            </motion.p>
          </header>

          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="space-y-12 border-t border-brandBorder/50 pt-12"
          >
            <div>
              <h3 className="font-sans text-xs uppercase tracking-widest text-brandDark font-bold mb-4">Direct Inquiry</h3>
              <ul className="space-y-3 font-sans text-brandMuted text-base font-light">
                <li><a href="mailto:signaturek.memories@gmail.com" className="hover:text-brandGold transition-colors">signaturek.memories@gmail.com</a></li>
                <li><a href="tel:+917382268582" className="hover:text-brandGold transition-colors">+91 7382268582</a></li>
              </ul>
            </div>

            <div>
              <h3 className="font-sans text-xs uppercase tracking-widest text-brandDark font-bold mb-4">Studio Location</h3>
              <address className="not-italic font-sans text-brandMuted text-base font-light">
                Kammanahalli, Bangalore, India
              </address>
            </div>

            <div>
              <h3 className="font-sans text-xs uppercase tracking-widest text-brandDark font-bold mb-4">Studio Hours</h3>
              <p className="font-sans text-brandMuted text-base font-light">
                Monday — Saturday<br />
                10:00 AM — 7:00 PM
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right Side: Form */}
        <div className="w-full lg:w-1/2">
          <motion.div 
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="bg-brandSurface border border-brandBorder rounded-3xl p-8 md:p-12 shadow-2xl shadow-brandDark/5"
          >
            <h3 className="font-serif text-3xl text-brandDark mb-8">Send a Message</h3>
            <ContactForm />
          </motion.div>
        </div>

      </div>
    </div>
  );
}
