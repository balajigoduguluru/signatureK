"use client";

import React, { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { submitEnquiry } from "@/lib/api/enquiries";
import { contactSchema, type ContactFormData } from "@/schemas";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export function ContactForm() {
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      message: "",
      source: "website",
    },
  });

  const onSubmit: SubmitHandler<ContactFormData> = async (data) => {
    setServerError("");
    setSuccess(false);
    try {
      await submitEnquiry({
        name: data.name,
        email: data.email || undefined,
        message: data.message,
        source: data.source,
      });
      setSuccess(true);
      reset();
    } catch (err: unknown) {
      console.error(err);
      setServerError(
        err instanceof Error ? err.message : "An unexpected error occurred. Please try again."
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-5 text-left bg-[var(--color-background)] p-8 rounded-2xl shadow-sm border border-[var(--color-border)] w-full"
    >
      {serverError && (
        <div className="p-4 text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {serverError}
        </div>
      )}
      {success && (
        <div className="p-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
          Thank you for your inquiry. We will get back to you soon.
        </div>
      )}

      <div>
        <label className="block font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-2">Name *</label>
        <input
          {...register("name")}
          placeholder="Jane Doe"
          className="w-full bg-brandBg border border-brandBorder rounded-xl px-4 py-3 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors"
        />
        {errors.name && (
          <p className="font-sans text-xs text-red-400 mt-1">{errors.name.message}</p>
        )}
      </div>

      <div>
        <label className="block font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-2">Email</label>
        <input
          type="email"
          {...register("email")}
          placeholder="jane@example.com"
          className="w-full bg-brandBg border border-brandBorder rounded-xl px-4 py-3 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors"
        />
        {errors.email && (
          <p className="font-sans text-xs text-red-400 mt-1">{errors.email.message}</p>
        )}
      </div>

      <div>
        <label className="block font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-2">Message *</label>
        <textarea
          rows={4}
          {...register("message")}
          placeholder="How can we help you?"
          className="w-full bg-brandBg border border-brandBorder rounded-xl px-4 py-3 font-sans text-sm text-brandDark outline-none focus:border-brandGold transition-colors resize-none"
        />
        {errors.message && (
          <p className="font-sans text-xs text-red-400 mt-1">{errors.message.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-4 w-full flex items-center justify-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold transition-colors rounded-xl py-3.5 font-sans font-medium cursor-pointer disabled:opacity-70"
      >
        {isSubmitting ? "Sending..." : "Send Inquiry"}
      </button>
    </form>
  );
}
