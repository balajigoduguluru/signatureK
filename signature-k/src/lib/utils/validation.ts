import { z } from 'zod';
import { ValidationError } from './errors';

const driveLinkRegex = /^https:\/\/(drive\.google\.com|docs\.google\.com)\/.*$/;

export const createOrderSchema = z.object({
  design_tier: z.enum(['basic', 'standard', 'premium']),
  print_collection: z.string().min(1),
  finish: z.string().min(1),
  size_tier: z.string().min(1),
  sheet_count: z.number().int().positive(),
  drive_link: z.string().regex(driveLinkRegex, 'Must be a valid Google Drive link'),
});

export const updateOrderSchema = z.object({
  status: z.enum([
    'awaiting_design', 'in_design', 'review', 'revision_requested', 
    'approved', 'printing', 'quality_check', 'dispatched', 'delivered'
  ]).optional(),
  designer_name: z.string().optional(),
  notes: z.string().optional(),
});

export const createEnquirySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address').optional(),
  phone: z.string().optional(),
  message: z.string().min(1, 'Message is required'),
  source: z.enum(['website', 'whatsapp', 'referral']).optional().default('website'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const refundActionSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  admin_note: z.string().optional(),
});

export function validateBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues.map((err: z.ZodIssue) => err.message).join(', ');
    throw new ValidationError(message);
  }
  return result.data;
}
