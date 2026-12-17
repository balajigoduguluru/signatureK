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

export const quoteCalculationSchema = z.object({
  tier: z.string().min(1, 'Design tier is required'),
  collection: z.string().min(1, 'Print collection is required'),
  finish: z.string().min(1, 'Finish is required'),
  size: z.string().min(1, 'Album size is required'),
  sheet_count: z.coerce
    .number()
    .int('Sheet count must be a whole number')
    .min(1, 'Sheet count must be at least 1')
    .max(200, 'Sheet count cannot exceed 200'),
  currency: z.enum(['INR', 'USD']).optional().default('INR'),
});

export const pdfDocumentRequestSchema = z.object({
  type: z.enum(['quotation', 'invoice']).default('quotation'),
  orderId: z.string().uuid().optional(),
  orderCode: z.string().min(1).optional(),
  currency: z.enum(['INR', 'USD']).default('INR'),
  taxRate: z.number().min(0).max(0.5).optional(),
  taxMode: z.enum(['cgst_sgst', 'igst', 'standard']).optional(),
  discountAmount: z.number().min(0).optional(),
  amountPaid: z.number().min(0).optional(),
  client: z.object({
    name: z.string().min(1, 'Client name is required'),
    email: z.string().email().optional().nullable(),
    phone: z.string().optional().nullable(),
  }),
  items: z
    .array(
      z.object({
        description: z.string().min(1),
        details: z.string().optional(),
        quantity: z.number().positive(),
        unitPrice: z.number().min(0),
      })
    )
    .min(1, 'At least one itemized entry is required'),
  notes: z.string().optional().nullable(),
});

export const createPricingSchema = z.object({
  tier: z.string().min(1, 'Tier is required'),
  collection: z.string().min(1, 'Collection is required'),
  finish: z.string().min(1, 'Finish is required'),
  size: z.string().min(1, 'Size is required'),
  rate: z.number().min(0, 'Rate must be >= 0'),
  is_active: z.boolean().default(true),
});

export const updatePricingSchema = createPricingSchema.partial();

export const driveVerifySchema = z.object({
  drive_link: z.string().url('Must be a valid URL'),
});

export function validateBody<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    const message = result.error.issues.map((err: z.ZodIssue) => err.message).join(', ');
    throw new ValidationError(message);
  }
  return result.data;
}
