"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, AlertCircle } from "lucide-react";
import Logo from "@/components/Logo";
import { loginAction } from "./actions";
import { useState } from "react";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    setError(null);
    const result = await loginAction(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-brandSurface">
      
      {/* LEFT SIDE - Imagery */}
      <div className="relative hidden md:flex w-1/2 h-screen bg-brandBg items-center justify-center overflow-hidden">
        <Image 
          src="https://images.unsplash.com/photo-1544377193-33dcf4d68fb5?q=80&w=2000&auto=format&fit=crop"
          alt="Luxury wedding album layout"
          fill
          className="object-cover opacity-90"
          priority
        />
        <div className="absolute inset-0 bg-brandDark/20 mix-blend-multiply" />
        
        {/* Aesthetic Overlay Quote */}
        <div className="absolute inset-0 p-16 flex flex-col justify-end bg-gradient-to-t from-brandDark/80 to-transparent">
          <p className="font-serif text-3xl text-brandSurface max-w-lg leading-tight mb-4">
            &quot;An album is not just a book, it is the physical architecture of a memory.&quot;
          </p>
          <span className="font-sans text-brandGold text-sm tracking-widest uppercase font-bold">Signature K Design Studio</span>
        </div>
      </div>

      {/* RIGHT SIDE - Form */}
      <div className="w-full md:w-1/2 h-screen flex items-center justify-center p-8 lg:p-24 bg-brandSurface">
        <div className="w-full max-w-md">
          
          <div className="mb-12">
            <div className="flex justify-center mb-8">
              <Link href="/" className="inline-block hover:opacity-90 transition-opacity">
                <Logo />
              </Link>
            </div>
            
            <h1 className="font-serif text-4xl text-brandDark mb-3">Admin Portal</h1>
            <p className="font-sans text-brandMuted text-sm">Sign in with your Signature K account to access the admin dashboard.</p>
          </div>

          <form action={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 text-red-500 p-4 rounded-xl text-sm flex items-center gap-2 border border-red-100">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}
            
            <div>
              <label className="block font-sans text-xs font-bold uppercase tracking-wider text-brandMuted mb-2">Email Address</label>
              <input
                name="email"
                type="email"
                placeholder="you@studio.com"
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-4 py-3 font-sans text-sm text-brandDark outline-none placeholder:text-brandMuted/60 focus:border-brandGold transition-colors"
                required
              />
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block font-sans text-xs font-bold uppercase tracking-wider text-brandMuted">Password</label>
              </div>
              <input
                name="password"
                type="password"
                placeholder="••••••••"
                className="w-full bg-brandBg border border-brandBorder rounded-xl px-4 py-3 font-sans text-sm text-brandDark outline-none placeholder:text-brandMuted/60 focus:border-brandGold transition-colors"
                required
              />
            </div>

            <button disabled={loading} type="submit" className="w-full flex items-center justify-center gap-2 bg-brandDark text-brandSurface hover:bg-brandGold transition-colors rounded-xl py-3.5 font-sans font-medium mt-8 group disabled:opacity-70">
              {loading ? "Authenticating..." : "Sign In"} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-10 text-center font-sans text-sm text-brandMuted border-t border-brandBorder pt-8">
            Trouble signing in? Contact your administrator.
          </div>
          
        </div>
      </div>
      
    </div>
  );
}
