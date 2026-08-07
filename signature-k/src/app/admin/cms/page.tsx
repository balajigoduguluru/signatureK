import React from "react";
import Link from "next/link";
import { FileText, MessageSquare, HelpCircle, ArrowRight } from "lucide-react";

interface CmsSection {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  meta: string;
}

const SECTIONS: CmsSection[] = [
  {
    href: "/admin/cms/blog",
    icon: FileText,
    title: "Blog Posts",
    description: "Publish and manage journal articles, stories, and studio updates shown to readers.",
    meta: "blog_posts table",
  },
  {
    href: "/admin/cms/testimonials",
    icon: MessageSquare,
    title: "Testimonials",
    description: "Curate client reviews and social proof used across the public site.",
    meta: "testimonials table",
  },
  {
    href: "/admin/cms/faq",
    icon: HelpCircle,
    title: "FAQ",
    description: "Answer the common questions from photographers and families.",
    meta: "faqs table",
  },
];

export default function AdminCMSIndexPage() {
  return (
    <div className="p-8 lg:p-12 w-full max-w-[1400px] mx-auto pb-32">
      <div className="mb-10">
        <h1 className="font-serif text-4xl text-brandDark mb-2 flex items-center gap-3">
          <FileText className="w-8 h-8 text-brandGold" />
          CMS &amp; Content
        </h1>
        <p className="font-sans text-brandMuted text-sm">
          Manage the content that powers the public site — journal, reviews, and answers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group bg-white border border-brandBorder rounded-2xl shadow-sm p-6 hover:border-brandGold transition-colors flex flex-col"
          >
            <div className="w-12 h-12 rounded-full bg-brandBg flex items-center justify-center text-brandGold border border-brandBorder mb-5 group-hover:scale-105 transition-transform">
              <section.icon className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-2xl text-zinc-900 mb-2">{section.title}</h2>
            <p className="font-sans text-sm text-zinc-600 leading-relaxed mb-5 flex-1">
              {section.description}
            </p>
            <div className="flex items-center justify-between">
              <code className="font-sans text-xs text-zinc-400">{section.meta}</code>
              <span className="inline-flex items-center gap-1 text-sm font-sans font-semibold text-zinc-900 group-hover:text-brandGold transition-colors">
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
