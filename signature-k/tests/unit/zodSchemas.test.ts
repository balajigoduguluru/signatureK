import { describe, expect, it } from 'vitest';
import {
  blogPostSchema,
  contactSchema,
  faqSchema,
  orderSchema,
  portfolioSchema,
  testimonialSchema,
} from '@/schemas';
import {
  createEnquirySchema,
  createOrderSchema,
  createPricingSchema,
  driveVerifySchema,
  loginSchema,
  pdfDocumentRequestSchema,
  quoteCalculationSchema,
  refundActionSchema,
  registerSchema,
  updateOrderSchema,
  validateBody,
} from '@/lib/utils/validation';
import { ValidationError } from '@/lib/utils/errors';

describe('Shared Zod DTO schemas and validateBody helper', () => {
  it('validates order DTOs and rejects non-Google Drive URLs', () => {
    const valid = validateBody(createOrderSchema, {
      design_tier: 'premium',
      print_collection: 'Luxe',
      finish: 'Velvet Matte',
      size_tier: '12x36',
      sheet_count: 40,
      drive_link: 'https://drive.google.com/drive/folders/1AbCDefGHijkl',
    });
    expect(valid.sheet_count).toBe(40);

    expect(() =>
      validateBody(createOrderSchema, {
        design_tier: 'premium',
        print_collection: 'Luxe',
        finish: 'Velvet Matte',
        size_tier: '12x36',
        sheet_count: 40,
        drive_link: 'https://evil.example.com/archive.zip',
      })
    ).toThrowError(ValidationError);

    expect(
      orderSchema.safeParse({
        design_tier: 'standard',
        print_collection: 'Classic',
        finish: 'Matte',
        size_tier: '12x18',
        sheet_count: '30',
        drive_link: 'https://docs.google.com/document/d/abc',
      }).success
    ).toBe(true);
  });

  it('validates pricing, quote, PDF, and refund DTOs', () => {
    expect(
      createPricingSchema.parse({
        tier: 'premium',
        collection: 'luxe',
        finish: 'matte',
        size: '12x36',
        rate: 500,
      })
    ).toMatchObject({ is_active: true });

    expect(
      quoteCalculationSchema.parse({
        tier: 'basic',
        collection: 'classic',
        finish: 'glossy',
        size: '12x18',
        sheet_count: '24',
      })
    ).toMatchObject({ sheet_count: 24, currency: 'INR' });

    expect(
      quoteCalculationSchema.safeParse({
        tier: 'basic',
        collection: 'classic',
        finish: 'glossy',
        size: '12x18',
        sheet_count: 0,
      }).success
    ).toBe(false);

    expect(
      pdfDocumentRequestSchema.safeParse({
        type: 'invoice',
        currency: 'INR',
        client: { name: 'Rohan Mehta', email: 'rohan@studio.in' },
        items: [{ description: 'Luxe 40-sheet Album', quantity: 1, unitPrice: 20000 }],
      }).success
    ).toBe(true);

    expect(
      refundActionSchema.safeParse({ status: 'approved', admin_note: 'Verified' })
        .success
    ).toBe(true);
  });

  it('validates CMS, contact, enquiry, auth, and Drive verify schemas', () => {
    expect(
      contactSchema.safeParse({
        name: 'Aarav',
        email: '',
        message: 'Looking for 12x36 wedding album quote.',
      }).success
    ).toBe(true);

    expect(
      createEnquirySchema.parse({
        name: 'Meera',
        message: 'Need rush print delivery',
      }).source
    ).toBe('website');

    expect(
      registerSchema.safeParse({
        email: 'user@example.com',
        password: 'short',
        name: 'Test',
      }).success
    ).toBe(false);

    expect(
      loginSchema.safeParse({
        email: 'admin@signaturek.com',
        password: 'strong-password-123',
      }).success
    ).toBe(true);

    expect(
      portfolioSchema.parse({
        title: 'Udaipur Heritage',
        category: 'Royal Weddings',
        image_url: 'https://images.unsplash.com/photo-1519741497674-611481863552',
      })
    ).toMatchObject({ is_featured: false, is_public: true });

    expect(
      blogPostSchema.safeParse({
        title: 'Archival Paper Guide',
        slug: 'archival-paper-guide',
        content: 'Deep dive into cotton rag vs metallic lustre.',
      }).success
    ).toBe(true);

    expect(
      testimonialSchema.safeParse({
        name: 'Priya Sharma',
        content: 'Flawless spreads and museum-grade binding.',
        rating: 5,
      }).success
    ).toBe(true);

    expect(
      faqSchema.safeParse({
        question: 'How long is turnaround?',
        answer: 'Design proofs take 3-5 business days.',
      }).success
    ).toBe(true);

    expect(
      updateOrderSchema.safeParse({ status: 'in_design', designer_name: 'Kiran' })
        .success
    ).toBe(true);

    expect(
      driveVerifySchema.safeParse({
        drive_link: 'https://drive.google.com/file/d/12345/view',
      }).success
    ).toBe(true);
  });
});
