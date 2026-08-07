"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { Loader2, ArrowLeft, CalendarDays } from "lucide-react";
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

export default function BlogPostPage() {
  const params = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPostRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<BlogPostRow>(`/api/blog_posts/${encodeURIComponent(params.slug)}`)
      .then((data) => {
        if (active) setPost(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load post.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brandBg flex items-center justify-center pt-28">
        <Loader2 className="w-8 h-8 animate-spin text-brandGold" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-brandBg pt-28 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="font-sans text-brandMuted mb-6">{error ?? "Post not found."}</p>
          <Link href="/blog" className="inline-flex items-center gap-2 text-brandGold font-sans text-sm uppercase tracking-widest font-semibold">
            <ArrowLeft className="w-4 h-4" /> Back to Journal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brandBg pt-28 pb-32 px-6">
      <article className="max-w-3xl mx-auto">
        <Link href="/blog" className="inline-flex items-center gap-2 text-brandMuted hover:text-brandGold font-sans text-sm uppercase tracking-widest font-semibold mb-10 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Journal
        </Link>

        <header className="mb-12">
          <div className="flex items-center gap-2 text-brandMuted font-sans text-sm mb-4">
            <CalendarDays className="w-4 h-4" />
            {formatDate(post.published_at ?? post.created_at)}
          </div>
          <h1 className="font-serif text-4xl md:text-5xl text-brandDark leading-tight mb-6">{post.title}</h1>
          {post.excerpt && (
            <p className="font-sans text-brandMuted text-lg leading-relaxed font-light">{post.excerpt}</p>
          )}
        </header>

        {post.cover_image && (
          <div className="relative aspect-[16/9] rounded-3xl overflow-hidden mb-12">
            <Image src={post.cover_image} alt={post.title} fill className="object-cover" />
          </div>
        )}

        <div className="prose prose-invert prose-gold font-sans text-brandDark leading-loose">
          {post.content.split("\n\n").map((paragraph, i) => (
            <p key={i} className="mb-6">{paragraph}</p>
          ))}
        </div>
      </article>
    </div>
  );
}
