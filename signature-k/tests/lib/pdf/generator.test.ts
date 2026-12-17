import { describe, expect, it } from 'vitest';
import {
  calculateDocumentTotals,
  generateSignatureKPdf,
} from '@/lib/pdf/generator';

describe('Signature K PDF Generator (pdfkit)', () => {
  it('computes itemized subtotals, discounts, CGST/SGST tax split, and balance due', () => {
    const totals = calculateDocumentTotals({
      items: [
        { description: 'Premium Album Print', quantity: 40, unitPrice: 350 },
        { description: 'Italian Box Packaging', quantity: 1, unitPrice: 2000 },
      ],
      discountAmount: 1000,
      taxRate: 0.18,
      taxMode: 'cgst_sgst',
      amountPaid: 8000,
    });

    expect(totals.subtotal).toBe(16000);
    expect(totals.discountAmount).toBe(1000);
    expect(totals.taxableAmount).toBe(15000);
    expect(totals.taxLines).toEqual([
      { label: 'CGST (9%)', ratePercent: 9, amount: 1350 },
      { label: 'SGST (9%)', ratePercent: 9, amount: 1350 },
    ]);
    expect(totals.totalTax).toBe(2700);
    expect(totals.grandTotal).toBe(17700);
    expect(totals.amountPaid).toBe(8000);
    expect(totals.balanceDue).toBe(9700);
  });

  it('renders a valid branded quotation and tax invoice PDF buffer', async () => {
    const quotation = await generateSignatureKPdf({
      type: 'quotation',
      documentNumber: 'QTN-SKM1001',
      issueDate: '2026-12-16',
      dueDate: '2026-12-30',
      orderCode: 'SKM1001',
      currency: 'INR',
      client: {
        name: 'Aarav Photography',
        email: 'studio@aarav.example',
        phone: '+91 98765 43210',
      },
      albumSpecs: {
        designTier: 'premium',
        printCollection: 'Linen Heirloom',
        finish: 'Matte Velvet',
        sizeTier: '12x36 in',
        sheetCount: 35,
      },
      items: [
        {
          description: 'Bespoke Album Design & Print',
          details: '35 spreads, flush mount archival paper',
          quantity: 35,
          unitPrice: 400,
        },
      ],
    });

    expect(Buffer.isBuffer(quotation.buffer)).toBe(true);
    expect(quotation.buffer.subarray(0, 7).toString('utf8')).toBe('%PDF-1.');
    expect(quotation.buffer.byteLength).toBeGreaterThan(1_000);
    expect(quotation.totals.grandTotal).toBe(16520);

    const invoice = await generateSignatureKPdf({
      type: 'invoice',
      documentNumber: 'INV-SKM1001',
      issueDate: '2026-12-16',
      orderCode: 'SKM1001',
      currency: 'USD',
      taxMode: 'standard',
      taxRate: 0.1,
      amountPaid: 100,
      paymentReference: 'pi_3Qxyz123',
      client: {
        name: 'Elena Studios',
        email: 'elena@example.com',
      },
      items: [
        {
          description: 'Signature Layflat Album',
          quantity: 20,
          unitPrice: 12,
        },
      ],
    });

    expect(invoice.buffer.subarray(0, 7).toString('utf8')).toBe('%PDF-1.');
    expect(invoice.totals.totalTax).toBe(24);
    expect(invoice.totals.grandTotal).toBe(264);
    expect(invoice.totals.balanceDue).toBe(164);
  });
});
