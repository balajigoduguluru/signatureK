import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { generateSignatureKPdf } from '@/lib/pdf/generator';
import { pdfDocumentRequestSchema, validateBody } from '@/lib/utils/validation';

export const POST = withApiHandler(
  async (request: NextRequest) => {
    await requireAuthenticatedActor(request);
    const body = await request.json();
    const input = validateBody(pdfDocumentRequestSchema, body);

    const prefix = input.type === 'invoice' ? 'INV' : 'QTN';
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = input.orderCode ?? Math.random().toString(36).slice(2, 7).toUpperCase();
    const documentNumber = `${prefix}-${stamp}-${suffix}`;

    const issueDate = new Date().toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1_000)
      .toISOString()
      .slice(0, 10);

    const { buffer } = await generateSignatureKPdf({
      type: input.type,
      documentNumber,
      issueDate,
      dueDate,
      orderCode: input.orderCode,
      currency: input.currency,
      taxRate: input.taxRate,
      taxMode: input.taxMode,
      discountAmount: input.discountAmount,
      amountPaid: input.amountPaid,
      client: input.client,
      items: input.items,
      notes: input.notes,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="SignatureK-${documentNumber}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  },
  { rateLimit: 'quote', routeName: 'quotations.pdf.create' }
);
