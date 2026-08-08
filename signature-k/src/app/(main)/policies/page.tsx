"use client";

import React from "react";
import { motion } from "framer-motion";
import { FadeInText } from "@/components/FadeInText";
import { CheckCircle2, ShieldAlert } from "lucide-react";

const SERVICE_PLANS = [
  {
    name: "Basic Plan",
    details: "High-quality JPEG delivery",
    perks: ["3 complimentary changes included"]
  },
  {
    name: "Standard Plan",
    details: "High-quality JPEG delivery",
    perks: ["5 complimentary changes included"]
  },
  {
    name: "Premium Plan",
    details: "JPEG + PSD source files + corrected photos",
    perks: ["10 complimentary changes included", "2 full revisions included"]
  }
];

const POLICIES = [
  { title: "File Delivery", desc: "PSD files and corrected photos are exclusively available under the Premium Plan." },
  { title: "Extra Changes", desc: "Changes beyond the complimentary limit are billed at ₹5 per change. Errors on our end are corrected free of charge." },
  { title: "Payment", desc: "50% advance is required before work begins; remaining 50% is due before final delivery." },
  { title: "Refund", desc: "No refunds will be issued once the project has been initiated." },
  { title: "Data Storage", desc: "Project files are retained for 30 days post-delivery, after which they may be permanently deleted." },
  { title: "Timeline", desc: "Work timeline begins only after complete and organized project data is received from the client." },
  { title: "Urgent Delivery", desc: "Expedited delivery requests may incur additional charges." },
  { title: "Data Submission", desc: "Providing properly selected and organized photographs is the client's responsibility." },
  { title: "Final Approval", desc: "Changes requested after preview approval will be treated as chargeable modifications." },
  { title: "Communication", desc: "All change requests must be submitted in written format." }
];

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-brandBg w-full selection:bg-brandGold selection:text-white pt-32 pb-40 px-6">
      <div className="max-w-4xl mx-auto">
        
        <header className="mb-24 border-b border-brandBorder pb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <span className="inline-block text-brandGold font-sans tracking-[0.3em] text-[0.65rem] sm:text-xs font-semibold uppercase mb-6">
              Legal & Terms
            </span>
          </motion.div>
          <h1 className="text-5xl md:text-7xl font-serif text-brandDark leading-[1.1] tracking-tight mb-8">
            <FadeInText text="Service Plans" />
            <FadeInText text="& Policies." />
          </h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="font-sans text-brandMuted text-lg leading-relaxed max-w-2xl font-light"
          >
            Please review our service plans and operational policies to understand how we deliver exceptional quality and maintain seamless collaborations.
          </motion.p>
        </header>

        {/* Service Plans */}
        <section className="mb-24">
          <div className="flex items-center gap-4 mb-10">
            <CheckCircle2 className="w-8 h-8 text-brandGold" />
            <h2 className="text-3xl md:text-4xl font-serif text-brandDark">Service Plans</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SERVICE_PLANS.map((plan, idx) => (
              <motion.div 
                key={plan.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="bg-brandSurface border border-brandBorder p-8 rounded-2xl hover:border-brandGold/50 transition-colors shadow-xl shadow-brandDark/5 flex flex-col h-full"
              >
                <h3 className="font-serif text-2xl text-brandDark mb-3">{plan.name}</h3>
                <p className="font-sans text-sm text-brandMuted leading-relaxed mb-6 pb-6 border-b border-brandBorder/50 flex-grow">
                  {plan.details}
                </p>
                <ul className="space-y-3">
                  {plan.perks.map((perk, i) => (
                    <li key={i} className="flex items-start gap-3 font-sans text-xs text-brandDark font-medium leading-relaxed tracking-wide">
                      <span className="text-brandGold mt-0.5">•</span>
                      {perk}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Policies */}
        <section>
          <div className="flex items-center gap-4 mb-12">
            <ShieldAlert className="w-8 h-8 text-brandGold" />
            <h2 className="text-3xl md:text-4xl font-serif text-brandDark">Operational Policies</h2>
          </div>

          <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 md:p-12 shadow-2xl shadow-brandDark/5">
            <div className="space-y-8">
              {POLICIES.map((policy, idx) => (
                <motion.div 
                  key={policy.title}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className="flex flex-col md:flex-row gap-2 md:gap-8 border-b border-brandBorder/30 pb-8 last:border-0 last:pb-0"
                >
                  <div className="md:w-1/3 shrink-0">
                    <h3 className="font-sans text-sm font-bold uppercase tracking-widest text-brandDark">
                      <span className="text-brandGold/50 mr-2">{String(idx + 4).padStart(2, '0')}.</span>
                      {policy.title}
                    </h3>
                  </div>
                  <div className="md:w-2/3">
                    <p className="font-sans text-brandMuted text-sm md:text-base leading-relaxed font-light">
                      {policy.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
