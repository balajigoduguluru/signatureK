"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, ChevronDown, Quote, Star } from "lucide-react";
import { apiGet } from "@/lib/api/http";

interface TestimonialRow {
  id: string;
  name: string;
  role: string | null;
  content: string;
  rating: number;
  avatar_url: string | null;
  is_published: boolean;
  created_at: string;
}

interface FaqRow {
  id: string;
  question: string;
  answer: string;
  display_order: number | null;
  is_published: boolean;
}

export default function TestimonialsPage() {
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([]);
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<TestimonialRow[]>("/api/testimonials"),
      apiGet<FaqRow[]>("/api/faqs"),
    ])
      .then(([t, f]) => {
        if (active) {
          setTestimonials(t ?? []);
          setFaqs(f ?? []);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">Client Love</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">Testimonials &amp; FAQ</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            What photographers and families say about working with Signature K.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
          </div>
        ) : error ? (
          <div className="bg-brandSurface border border-brandBorder rounded-2xl p-10 text-center">
            <p className="font-sans text-brandMuted mb-4">{error}</p>
          </div>
        ) : (
          <>
            {/* Testimonials */}
            <section className="mb-24">
              {testimonials.length === 0 ? (
                <p className="text-center font-sans text-brandMuted py-12">Client stories are being collected.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {testimonials.map((t, i) => (
                    <motion.div
                      key={t.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: i * 0.05 }}
                      className="bg-brandSurface border border-brandBorder rounded-3xl p-8 flex flex-col"
                    >
                      <Quote className="w-8 h-8 text-brandGold/60 mb-6" />
                      <p className="font-serif text-lg text-brandDark leading-relaxed mb-8 flex-1">{t.content}</p>
                      <div className="flex items-center gap-4 pt-6 border-t border-brandBorder/60">
                        {t.avatar_url ? (
                          <div className="w-12 h-12 rounded-full overflow-hidden relative">
                            <Image src={t.avatar_url} alt={t.name} fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-brandDark/60 flex items-center justify-center font-serif text-brandGold">
                            {t.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-sans text-sm font-semibold text-brandDark">{t.name}</p>
                          {t.role && <p className="font-sans text-xs text-brandMuted">{t.role}</p>}
                          <div className="flex gap-0.5 mt-1">
                            {Array.from({ length: Math.min(5, Math.max(1, t.rating)) }).map((_, s) => (
                              <Star key={s} className="w-3 h-3 fill-brandGold text-brandGold" />
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </section>

            {/* FAQ */}
            <section className="max-w-3xl mx-auto">
              <h2 className="font-serif text-4xl text-brandDark mb-10 text-center">Frequently Asked Questions</h2>
              {faqs.length === 0 ? (
                <p className="text-center font-sans text-brandMuted py-12">FAQ is being prepared.</p>
              ) : (
                <div className="space-y-4">
                  {faqs.map((faq) => {
                    const open = openFaq === faq.id;
                    return (
                      <div key={faq.id} className="bg-brandSurface border border-brandBorder rounded-2xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(open ? null : faq.id)}
                          className="w-full flex items-center justify-between gap-4 p-6 text-left cursor-pointer"
                        >
                          <span className="font-serif text-lg text-brandDark">{faq.question}</span>
                          <ChevronDown className={`w-5 h-5 text-brandGold transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
                        </button>
                        <AnimatePresence initial={false}>
                          {open && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.3 }}
                              className="overflow-hidden"
                            >
                              <p className="px-6 pb-6 font-sans text-brandMuted leading-relaxed">{faq.answer}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}