import { describe, expect, it } from 'vitest';
import {
  generateOpenApiSpec,
  zodToOpenApiSchema,
} from '@/lib/openapi/generator';
import { quoteCalculationSchema } from '@/lib/utils/validation';

describe('OpenAPI 3.1 specification generator', () => {
  it('converts shared Zod v4 schemas directly into OpenAPI 3.1 JSON Schema', () => {
    const schema = zodToOpenApiSchema(quoteCalculationSchema);
    expect(schema.$schema).toBeUndefined();
    expect(schema.type).toBe('object');
    expect(schema.properties).toBeDefined();

    const props = schema.properties as Record<string, { type?: string }>;
    expect(props.tier?.type).toBe('string');
    expect(props.sheet_count?.type).toBe('integer');
  });

  it('produces a valid OpenAPI 3.1.0 spec covering pricing, portfolio, orders, admin, and docs endpoints', () => {
    const spec = generateOpenApiSpec('https://studio.signaturek.com');

    expect(spec.openapi).toBe('3.1.0');
    expect(spec.jsonSchemaDialect).toBe(
      'https://json-schema.org/draft/2020-12/schema'
    );
    expect(spec.info.title).toBe('Signature K Studio API');
    expect(spec.servers[0]?.url).toBe('https://studio.signaturek.com');

    // Schema components derived from Zod
    expect(spec.components.schemas.CreateOrderRequest).toBeDefined();
    expect(spec.components.schemas.CreatePricingRequest).toBeDefined();
    expect(spec.components.schemas.PortfolioInput).toBeDefined();
    expect(spec.components.schemas.DriveVerifyRequest).toBeDefined();
    expect(spec.components.schemas.PdfDocumentRequest).toBeDefined();

    // Security schemes
    expect(spec.components.securitySchemes.SessionCookie).toBeDefined();
    expect(spec.components.securitySchemes.BearerAuth).toBeDefined();

    // Critical paths
    expect(spec.paths['/api/pricing']?.get).toBeDefined();
    expect(spec.paths['/api/portfolio']?.get).toBeDefined();
    expect(spec.paths['/api/quotes']?.post).toBeDefined();
    expect(spec.paths['/api/orders']?.post).toBeDefined();
    expect(spec.paths['/api/uploads/verify']?.post).toBeDefined();
    expect(spec.paths['/api/admin/pricing/{id}']?.patch).toBeDefined();
    expect(spec.paths['/api/admin/portfolio/{id}']?.delete).toBeDefined();
    expect(spec.paths['/api/openapi.json']?.get).toBeDefined();
  });
});
