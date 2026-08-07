"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { Loader2, ArrowRight, CalendarDays } from "lucide-react";
import { apiGet } from "@/lib/api/http";

interface BlogPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<BlogPostRow[]>("/api/blog_posts")
      .then((data) => {
        if (active) setPosts(data ?? []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load posts.");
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
          <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brandGold mb-4">The Journal</p>
          <h1 className="font-serif text-5xl md:text-6xl text-brandDark mb-6 tracking-tight">Stories &amp; Craft</h1>
          <p className="font-sans text-brandMuted text-lg leading-relaxed font-light max-w-xl mx-auto">
            Musings on album design, printing, and the art of preserving memory.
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
        ) : posts.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-sans text-brandMuted">New stories are on the way. Check back soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
              >
                <Link href={`/blog/${post.slug}`} className="group block bg-brandSurface border border-brandBorder rounded-3xl overflow-hidden hover:border-brandGold/40 transition-colors">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    {post.cover_image ? (
                      <Image
                        src={post.cover_image}
                        alt={post.title}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-brandDark/40" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-brandDark/70 to-transparent opacity-60" />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-brandMuted font-sans text-xs mb-3">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {formatDate(post.published_at ?? post.created_at)}
                    </div>
                    <h2 className="font-serif text-xl text-brandDark leading-snug mb-3 group-hover:text-brandGold transition-colors">
                      {post.title}
                    </h2>
                    {post.excerpt && (
                      <p className="font-sans text-sm text-brandMuted leading-relaxed mb-4 line-clamp-3">{post.excerpt}</p>
                    )}
                    <span className="inline-flex items-center gap-1.5 text-brandGold font-sans text-xs uppercase tracking-widest font-semibold">
                      Read Story <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}