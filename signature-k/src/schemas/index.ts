import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address").optional().or(z.literal("")),
  phone: z.string().optional(),
  message: z.string().min(5, "Message must be at least 5 characters"),
  source: z.enum(["website", "whatsapp", "referral"]).optional(),
});

export type ContactFormData = z.infer<typeof contactSchema>;

export const orderSchema = z.object({
  design_tier: z.enum(["basic", "standard", "premium"], {
    message: "Please select a valid design tier",
  }),
  print_collection: z.string().min(1, "Please select a print collection"),
  finish: z.string().min(1, "Please select a finish"),
  size_tier: z.string().min(1, "Please select a size"),
  sheet_count: z.coerce
    .number()
    .int("Sheet count must be a whole number")
    .positive("Sheet count must be greater than 0"),
  drive_link: z
    .string()
    .url("Must be a valid URL")
    .refine(
      (val) => val.includes("drive.google.com") || val.includes("docs.google.com"),
      { message: "Must be a valid Google Drive or Google Docs link" }
    ),
});

export type OrderFormData = z.infer<typeof orderSchema>;

export const blogPostSchema = z.object({
  title: z.string().min(2, "Title is required"),
  slug: z.string().min(2, "Slug is required"),
  excerpt: z.string().optional().nullable(),
  content: z.string().min(10, "Content is required"),
  cover_image: z.string().url("Must be a valid URL").optional().or(z.literal("")).nullable(),
  is_published: z.boolean().default(false),
  published_at: z.string().optional().nullable(),
});

export type BlogPostFormData = z.infer<typeof blogPostSchema>;

export const testimonialSchema = z.object({
  name: z.string().min(2, "Name is required"),
  role: z.string().optional().nullable(),
  content: z.string().min(5, "Content is required"),
  rating: z.coerce.number().int().min(1).max(5),
  avatar_url: z.string().url("Must be a valid URL").optional().or(z.literal("")).nullable(),
  is_published: z.boolean().default(true),
});

export type TestimonialFormData = z.infer<typeof testimonialSchema>;

export const faqSchema = z.object({
  question: z.string().min(5, "Question is required"),
  answer: z.string().min(5, "Answer is required"),
  display_order: z.coerce.number().int().optional().nullable(),
  is_published: z.boolean().default(true),
});

export type FaqFormData = z.infer<typeof faqSchema>;

export const portfolioSchema = z.object({
  title: z.string().min(2, "Title is required"),
  category: z.string().min(2, "Category is required"),
  description: z.string().optional().nullable(),
  image_url: z.string().url("Must be a valid image URL"),
  display_order: z.coerce.number().int().optional().nullable(),
  is_featured: z.boolean().default(false),
  is_public: z.boolean().default(true),
});

export type PortfolioFormData = z.infer<typeof portfolioSchema>;
