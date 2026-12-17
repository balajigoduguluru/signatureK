import { z } from 'zod';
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
  updatePricingSchema,
} from '@/lib/utils/validation';

export interface OpenApiJsonSchema {
  $schema?: string;
  [key: string]: unknown;
}

export interface OpenApiSpecDocument {
  openapi: '3.1.0';
  jsonSchemaDialect: 'https://json-schema.org/draft/2020-12/schema';
  info: {
    title: string;
    version: string;
    description: string;
    contact: {
      name: string;
      email: string;
    };
  };
  servers: Array<{ url: string; description: string }>;
  tags: Array<{ name: string; description: string }>;
  components: {
    securitySchemes: Record<string, unknown>;
    schemas: Record<string, OpenApiJsonSchema>;
    responses: Record<string, unknown>;
  };
  paths: Record<string, Record<string, unknown>>;
}

/**
 * Converts a Zod v4 schema directly to an OpenAPI 3.1-compatible JSON Schema 2020-12 object.
 */
export function zodToOpenApiSchema(schema: z.ZodType): OpenApiJsonSchema {
  const converted = z.toJSONSchema(schema, {
    unrepresentable: 'any',
  }) as OpenApiJsonSchema;

  const { $schema: _ignored, ...rest } = converted;
  void _ignored;
  return rest;
}

function refSchema(name: string): { $ref: string } {
  return { $ref: `#/components/schemas/${name}` };
}

function envelopeOf(dataSchema: unknown) {
  return {
    type: 'object',
    required: ['success'],
    properties: {
      success: { type: 'boolean' },
      data: dataSchema,
      error: { type: ['string', 'null'] },
      requestId: { type: 'string', format: 'uuid' },
    },
  };
}

export function generateOpenApiSpec(baseUrl?: string): OpenApiSpecDocument {
  const servers: Array<{ url: string; description: string }> = [
    { url: '/', description: 'Current studio deployment' },
  ];
  if (baseUrl?.trim()) {
    servers.unshift({ url: baseUrl.trim(), description: 'Configured server' });
  }

  const componentSchemas: Record<string, OpenApiJsonSchema> = {
    // Generated directly from shared Zod validation schemas
    ContactFormInput: zodToOpenApiSchema(contactSchema),
    OrderFormInput: zodToOpenApiSchema(orderSchema),
    CreateOrderRequest: zodToOpenApiSchema(createOrderSchema),
    UpdateOrderRequest: zodToOpenApiSchema(updateOrderSchema),
    CreateEnquiryRequest: zodToOpenApiSchema(createEnquirySchema),
    QuoteCalculationRequest: zodToOpenApiSchema(quoteCalculationSchema),
    PdfDocumentRequest: zodToOpenApiSchema(pdfDocumentRequestSchema),
    LoginRequest: zodToOpenApiSchema(loginSchema),
    RegisterRequest: zodToOpenApiSchema(registerSchema),
    RefundActionRequest: zodToOpenApiSchema(refundActionSchema),
    CreatePricingRequest: zodToOpenApiSchema(createPricingSchema),
    UpdatePricingRequest: zodToOpenApiSchema(updatePricingSchema),
    PortfolioInput: zodToOpenApiSchema(portfolioSchema),
    PortfolioPatchInput: zodToOpenApiSchema(portfolioSchema.partial()),
    BlogPostInput: zodToOpenApiSchema(blogPostSchema),
    TestimonialInput: zodToOpenApiSchema(testimonialSchema),
    FaqInput: zodToOpenApiSchema(faqSchema),
    DriveVerifyRequest: zodToOpenApiSchema(driveVerifySchema),

    // Standard platform record & envelope schemas
    ApiErrorResponse: {
      type: 'object',
      required: ['success', 'error'],
      properties: {
        success: { type: 'boolean', const: false },
        error: { type: 'string' },
        code: { type: 'string' },
        requestId: { type: 'string' },
      },
    },
    PricingItem: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        tier: { type: 'string' },
        collection: { type: 'string' },
        finish: { type: 'string' },
        size: { type: 'string' },
        rate: { type: 'number', minimum: 0 },
        is_active: { type: 'boolean' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    QuoteCalculationResponse: {
      type: 'object',
      properties: {
        pricing_id: { type: 'string', format: 'uuid' },
        tier: { type: 'string' },
        collection: { type: 'string' },
        finish: { type: 'string' },
        size: { type: 'string' },
        sheet_count: { type: 'integer', minimum: 1 },
        rate_per_sheet_inr: { type: 'number' },
        total_inr: { type: 'number' },
        total_usd: { type: 'number' },
        currency: { type: 'string', enum: ['INR', 'USD'] },
      },
    },
    PortfolioItem: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        title: { type: 'string' },
        category: { type: 'string' },
        description: { type: ['string', 'null'] },
        image_url: { type: 'string', format: 'uri' },
        display_order: { type: ['integer', 'null'] },
        is_featured: { type: 'boolean' },
        is_public: { type: 'boolean' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    OrderRecord: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        order_code: { type: 'string' },
        photographer_id: { type: 'string', format: 'uuid' },
        status: {
          type: 'string',
          enum: [
            'awaiting_design',
            'in_design',
            'review',
            'revision_requested',
            'approved',
            'printing',
            'quality_check',
            'dispatched',
            'delivered',
          ],
        },
        design_tier: { type: 'string', enum: ['basic', 'standard', 'premium'] },
        print_collection: { type: 'string' },
        finish: { type: 'string' },
        size_tier: { type: 'string' },
        sheet_count: { type: 'integer' },
        drive_link: { type: 'string', format: 'uri' },
        drive_access_ok: { type: 'boolean' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    UploadVerificationResult: {
      type: 'object',
      properties: {
        clean: { type: 'boolean' },
        filename: { type: 'string' },
        detectedMime: { type: ['string', 'null'] },
        sizeBytes: { type: 'integer' },
        sha256: { type: 'string' },
        findings: { type: 'array', items: { type: 'string' } },
      },
    },
  };

  const idPathParam = {
    name: 'id',
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  };

  return {
    openapi: '3.1.0',
    jsonSchemaDialect: 'https://json-schema.org/draft/2020-12/schema',
    info: {
      title: 'Signature K Studio API',
      version: '1.0.0',
      description:
        'Production REST API specification auto-generated from shared Zod schemas. Covers public catalog & quote calculation, client portal order & upload workflows, PDF generation, payment webhooks, and Superadmin/Admin studio management.',
      contact: {
        name: 'Signature K Engineering',
        email: 'studio@signaturek.com',
      },
    },
    servers,
    tags: [
      {
        name: 'Public Catalog',
        description:
          'Redis cache-aside public pricing matrix, portfolio showcase, and enquiry capture.',
      },
      {
        name: 'Quotes & Pricing',
        description: 'Live multi-currency album pricing calculations and PDF quotations.',
      },
      {
        name: 'Authentication',
        description:
          'HttpOnly session cookie lifecycle with sliding refresh-token rotation.',
      },
      {
        name: 'Orders & Uploads',
        description:
          'Client-authenticated order submission, status tracking, and magic-byte/Drive upload verification.',
      },
      {
        name: 'Admin CMS & Operations',
        description:
          'RBAC-protected Admin and Superadmin catalog, CMS, and order fulfillment routes with automatic Redis invalidation.',
      },
      {
        name: 'Webhooks & System',
        description:
          'Signature-verified Razorpay/Stripe webhooks, 30-day retention cron, and API documentation.',
      },
    ],
    components: {
      securitySchemes: {
        SessionCookie: {
          type: 'apiKey',
          in: 'cookie',
          name: 'sk_access_token',
          description: 'HttpOnly SameSite=Strict signed access token cookie.',
        },
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        WebhookHmacSignature: {
          type: 'apiKey',
          in: 'header',
          name: 'x-razorpay-signature',
          description:
            'HMAC verification header (x-razorpay-signature or stripe-signature).',
        },
      },
      schemas: componentSchemas,
      responses: {
        ValidationError: {
          description: 'Validation failed',
          content: {
            'application/json': { schema: refSchema('ApiErrorResponse') },
          },
        },
        Unauthorized: {
          description: 'Authentication required',
          content: {
            'application/json': { schema: refSchema('ApiErrorResponse') },
          },
        },
        Forbidden: {
          description: 'Insufficient RBAC role or permission',
          content: {
            'application/json': { schema: refSchema('ApiErrorResponse') },
          },
        },
        RateLimited: {
          description: 'Sliding-window rate limit exceeded',
          content: {
            'application/json': { schema: refSchema('ApiErrorResponse') },
          },
        },
      },
    },
    paths: {
      '/api/pricing': {
        get: {
          tags: ['Public Catalog', 'Quotes & Pricing'],
          summary: 'List active pricing matrix',
          description:
            'Served through L1 memory + Redis cache-aside (`sk:cache:pricing:active:v1`) with sub-millisecond reads and `X-Cache` telemetry headers.',
          responses: {
            '200': {
              description: 'Active pricing matrix rows',
              content: {
                'application/json': {
                  schema: envelopeOf({
                    type: 'array',
                    items: refSchema('PricingItem'),
                  }),
                },
              },
            },
            '429': { $ref: '#/components/responses/RateLimited' },
          },
        },
      },
      '/api/quotes': {
        post: {
          tags: ['Quotes & Pricing'],
          summary: 'Calculate album quote',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: refSchema('QuoteCalculationRequest'),
              },
            },
          },
          responses: {
            '200': {
              description: 'Calculated multi-currency quote',
              content: {
                'application/json': {
                  schema: envelopeOf(refSchema('QuoteCalculationResponse')),
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '404': { description: 'Pricing tier combination not found' },
            '429': { $ref: '#/components/responses/RateLimited' },
          },
        },
      },
      '/api/portfolio': {
        get: {
          tags: ['Public Catalog'],
          summary: 'List public portfolio items',
          description:
            'Served through L1 memory + Redis cache-aside (`sk:cache:portfolio:public:v1`) and invalidated automatically on Admin CMS writes.',
          responses: {
            '200': {
              description: 'Public portfolio gallery items',
              content: {
                'application/json': {
                  schema: envelopeOf({
                    type: 'array',
                    items: refSchema('PortfolioItem'),
                  }),
                },
              },
            },
          },
        },
      },
      '/api/enquiries': {
        post: {
          tags: ['Public Catalog'],
          summary: 'Submit studio enquiry',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: refSchema('CreateEnquiryRequest'),
              },
            },
          },
          responses: {
            '201': { description: 'Enquiry recorded' },
            '400': { $ref: '#/components/responses/ValidationError' },
            '429': { $ref: '#/components/responses/RateLimited' },
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Authentication'],
          summary: 'Sign in and issue HttpOnly session cookies',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('LoginRequest') },
            },
          },
          responses: {
            '200': { description: 'Session established with HttpOnly cookies' },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '429': { $ref: '#/components/responses/RateLimited' },
          },
        },
      },
      '/api/auth/refresh': {
        post: {
          tags: ['Authentication'],
          summary: 'Rotate refresh token and renew access cookie',
          security: [{ SessionCookie: [] }],
          responses: {
            '200': { description: 'Tokens rotated cleanly' },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/api/auth/logout': {
        post: {
          tags: ['Authentication'],
          summary: 'Revoke session family and clear cookies',
          security: [{ SessionCookie: [] }],
          responses: {
            '200': { description: 'Session revoked' },
          },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Authentication'],
          summary: 'Fetch authenticated user profile',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: {
            '200': { description: 'Authenticated user profile' },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/api/orders': {
        get: {
          tags: ['Orders & Uploads'],
          summary: 'List authenticated client orders',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [
            {
              name: 'status',
              in: 'query',
              required: false,
              schema: { type: 'string' },
            },
          ],
          responses: {
            '200': {
              description: 'Client orders list',
              content: {
                'application/json': {
                  schema: envelopeOf({
                    type: 'array',
                    items: refSchema('OrderRecord'),
                  }),
                },
              },
            },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
        post: {
          tags: ['Orders & Uploads'],
          summary: 'Create album order with Google Drive verification',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('CreateOrderRequest') },
            },
          },
          responses: {
            '200': {
              description: 'Order created and Google Drive link verified',
              content: {
                'application/json': {
                  schema: envelopeOf(refSchema('OrderRecord')),
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/api/orders/{id}/pdf': {
        get: {
          tags: ['Quotes & Pricing', 'Orders & Uploads'],
          summary: 'Download branded order invoice or quotation PDF',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [
            idPathParam,
            {
              name: 'type',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['quotation', 'invoice'] },
            },
          ],
          responses: {
            '200': {
              description: 'PDF document stream',
              content: {
                'application/pdf': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Order not found' },
          },
        },
      },
      '/api/quotations/pdf': {
        post: {
          tags: ['Quotes & Pricing'],
          summary: 'Generate custom itemized quotation or invoice PDF',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('PdfDocumentRequest') },
            },
          },
          responses: {
            '200': {
              description: 'Generated PDF document',
              content: {
                'application/pdf': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
            '400': { $ref: '#/components/responses/ValidationError' },
            '401': { $ref: '#/components/responses/Unauthorized' },
          },
        },
      },
      '/api/uploads/verify': {
        post: {
          tags: ['Orders & Uploads'],
          summary: 'Verify uploaded file magic bytes/malware or Google Drive link',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('DriveVerifyRequest') },
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file'],
                  properties: {
                    file: { type: 'string', format: 'binary' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Upload clean or Drive link verified',
              content: {
                'application/json': {
                  schema: envelopeOf(refSchema('UploadVerificationResult')),
                },
              },
            },
            '401': { $ref: '#/components/responses/Unauthorized' },
            '422': { description: 'File quarantined by scanner' },
          },
        },
      },
      '/api/admin/pricing': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List all pricing rows (admin)',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: {
            '200': { description: 'All pricing entries' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
        post: {
          tags: ['Admin CMS & Operations'],
          summary: 'Create pricing row and invalidate pricing Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: refSchema('CreatePricingRequest'),
              },
            },
          },
          responses: {
            '201': { description: 'Pricing row created and cache invalidated' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/pricing/{id}': {
        patch: {
          tags: ['Admin CMS & Operations'],
          summary: 'Update pricing row and invalidate pricing Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: refSchema('UpdatePricingRequest'),
              },
            },
          },
          responses: {
            '200': { description: 'Pricing row updated and cache invalidated' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Pricing row not found' },
          },
        },
        delete: {
          tags: ['Admin CMS & Operations'],
          summary: 'Delete pricing row and invalidate pricing Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          responses: {
            '200': { description: 'Pricing row deleted and cache invalidated' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/portfolio': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List all portfolio items (admin)',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: {
            '200': { description: 'All portfolio records' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
        post: {
          tags: ['Admin CMS & Operations'],
          summary: 'Create portfolio item and invalidate portfolio Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('PortfolioInput') },
            },
          },
          responses: {
            '201': {
              description: 'Portfolio item created and cache invalidated',
            },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/portfolio/{id}': {
        patch: {
          tags: ['Admin CMS & Operations'],
          summary: 'Update portfolio item and invalidate portfolio Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: refSchema('PortfolioPatchInput'),
              },
            },
          },
          responses: {
            '200': {
              description: 'Portfolio item updated and cache invalidated',
            },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
        delete: {
          tags: ['Admin CMS & Operations'],
          summary: 'Delete portfolio item and invalidate portfolio Redis cache',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          responses: {
            '200': {
              description: 'Portfolio item deleted and cache invalidated',
            },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/orders': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List all studio orders',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: {
            '200': { description: 'All studio orders' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/orders/{id}': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'Inspect single order details',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          responses: {
            '200': { description: 'Order detail' },
            '403': { $ref: '#/components/responses/Forbidden' },
            '404': { description: 'Order not found' },
          },
        },
        patch: {
          tags: ['Admin CMS & Operations'],
          summary: 'Update order production status',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          parameters: [idPathParam],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('UpdateOrderRequest') },
            },
          },
          responses: {
            '200': { description: 'Order updated' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/admin/blog_posts': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List CMS blog posts',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: { '200': { description: 'Blog posts' } },
        },
        post: {
          tags: ['Admin CMS & Operations'],
          summary: 'Create CMS blog post',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('BlogPostInput') },
            },
          },
          responses: { '201': { description: 'Blog post created' } },
        },
      },
      '/api/admin/faqs': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List CMS FAQs',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: { '200': { description: 'FAQs' } },
        },
        post: {
          tags: ['Admin CMS & Operations'],
          summary: 'Create CMS FAQ',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('FaqInput') },
            },
          },
          responses: { '201': { description: 'FAQ created' } },
        },
      },
      '/api/admin/testimonials': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'List CMS testimonials',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: { '200': { description: 'Testimonials' } },
        },
        post: {
          tags: ['Admin CMS & Operations'],
          summary: 'Create CMS testimonial',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: refSchema('TestimonialInput') },
            },
          },
          responses: { '201': { description: 'Testimonial created' } },
        },
      },
      '/api/admin/analytics': {
        get: {
          tags: ['Admin CMS & Operations'],
          summary: 'Fetch studio counts overview',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: { '200': { description: 'Orders, users, enquiries counts' } },
        },
      },
      '/api/admin/toggles': {
        patch: {
          tags: ['Admin CMS & Operations'],
          summary: 'Update feature toggles (superadmin only)',
          security: [{ SessionCookie: [] }, { BearerAuth: [] }],
          responses: {
            '200': { description: 'Feature toggles updated' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/webhooks/razorpay': {
        post: {
          tags: ['Webhooks & System'],
          summary: 'Handle signature-verified idempotent Razorpay webhooks',
          security: [{ WebhookHmacSignature: [] }],
          responses: {
            '200': { description: 'Event processed or deduplicated' },
            '401': { description: 'Invalid HMAC signature' },
          },
        },
      },
      '/api/webhooks/stripe': {
        post: {
          tags: ['Webhooks & System'],
          summary: 'Handle signature-verified idempotent Stripe webhooks',
          security: [{ WebhookHmacSignature: [] }],
          responses: {
            '200': { description: 'Event processed or deduplicated' },
            '401': { description: 'Invalid Stripe signature' },
          },
        },
      },
      '/api/cron/media-retention': {
        post: {
          tags: ['Webhooks & System'],
          summary:
            'Run 30-day client media deletion sweep (cron secret or superadmin)',
          security: [{ BearerAuth: [] }, { SessionCookie: [] }],
          responses: {
            '200': { description: 'Retention sweep summary' },
            '403': { $ref: '#/components/responses/Forbidden' },
          },
        },
      },
      '/api/openapi.json': {
        get: {
          tags: ['Webhooks & System'],
          summary: 'Fetch auto-generated OpenAPI 3.1.0 specification',
          responses: {
            '200': { description: 'OpenAPI 3.1.0 JSON schema document' },
          },
        },
      },
    },
  };
}
