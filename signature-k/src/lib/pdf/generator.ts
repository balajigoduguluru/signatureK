import PDFDocument from 'pdfkit';

export type PdfDocumentType = 'quotation' | 'invoice';
export type PdfCurrency = 'INR' | 'USD';
export type TaxMode = 'cgst_sgst' | 'igst' | 'standard';

export interface PdfLineItemInput {
  description: string;
  details?: string;
  quantity: number;
  unitPrice: number;
}

export interface ComputedLineItem extends PdfLineItemInput {
  lineTotal: number;
}

export interface TaxBreakdownLine {
  label: string;
  ratePercent: number;
  amount: number;
}

export interface ComputedDocumentTotals {
  items: ComputedLineItem[];
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxLines: TaxBreakdownLine[];
  totalTax: number;
  grandTotal: number;
  amountPaid: number;
  balanceDue: number;
}

export interface SignatureKPdfInput {
  type: PdfDocumentType;
  documentNumber: string;
  issueDate: string;
  dueDate?: string;
  orderCode?: string;
  currency?: PdfCurrency;
  taxRate?: number; // e.g., 0.18 for 18% GST
  taxMode?: TaxMode;
  discountAmount?: number;
  amountPaid?: number;
  client: {
    name: string;
    email?: string | null;
    phone?: string | null;
  };
  albumSpecs?: {
    designTier?: string;
    printCollection?: string;
    finish?: string;
    sizeTier?: string;
    sheetCount?: number;
    revisionsIncluded?: number;
  };
  items: PdfLineItemInput[];
  notes?: string | null;
  paymentReference?: string | null;
}

const BRAND_COLORS = {
  obsidian: '#0B0B0B',
  surface: '#141414',
  gold: '#C9A86A',
  goldDark: '#9A783A',
  ivory: '#F8F6F1',
  ink: '#1A1A1A',
  muted: '#666666',
  border: '#E5DFD3',
  softRow: '#FAF8F3',
} as const;

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatPdfMoney(amount: number, currency: PdfCurrency): string {
  const formatted = amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'USD' ? `USD ${formatted}` : `INR ${formatted}`;
}

export function calculateDocumentTotals(params: {
  items: PdfLineItemInput[];
  discountAmount?: number;
  taxRate?: number;
  taxMode?: TaxMode;
  amountPaid?: number;
}): ComputedDocumentTotals {
  const computedItems: ComputedLineItem[] = params.items.map((item) => ({
    ...item,
    lineTotal: roundCurrency(item.quantity * item.unitPrice),
  }));

  const subtotal = roundCurrency(
    computedItems.reduce((sum, item) => sum + item.lineTotal, 0)
  );
  const discountAmount = Math.min(
    subtotal,
    Math.max(0, roundCurrency(params.discountAmount ?? 0))
  );
  const taxableAmount = roundCurrency(subtotal - discountAmount);

  const taxRate = Math.max(0, params.taxRate ?? 0.18);
  const taxMode: TaxMode = params.taxMode ?? 'cgst_sgst';
  const ratePercent = roundCurrency(taxRate * 100);

  const taxLines: TaxBreakdownLine[] = [];
  if (taxRate > 0) {
    if (taxMode === 'cgst_sgst') {
      const halfRate = roundCurrency(ratePercent / 2);
      const cgst = roundCurrency((taxableAmount * taxRate) / 2);
      const sgst = roundCurrency(taxableAmount * taxRate - cgst);
      taxLines.push(
        { label: `CGST (${halfRate}%)`, ratePercent: halfRate, amount: cgst },
        { label: `SGST (${halfRate}%)`, ratePercent: halfRate, amount: sgst }
      );
    } else if (taxMode === 'igst') {
      taxLines.push({
        label: `IGST (${ratePercent}%)`,
        ratePercent,
        amount: roundCurrency(taxableAmount * taxRate),
      });
    } else {
      taxLines.push({
        label: `Tax (${ratePercent}%)`,
        ratePercent,
        amount: roundCurrency(taxableAmount * taxRate),
      });
    }
  }

  const totalTax = roundCurrency(
    taxLines.reduce((sum, line) => sum + line.amount, 0)
  );
  const grandTotal = roundCurrency(taxableAmount + totalTax);
  const amountPaid = Math.min(
    grandTotal,
    Math.max(0, roundCurrency(params.amountPaid ?? 0))
  );
  const balanceDue = roundCurrency(grandTotal - amountPaid);

  return {
    items: computedItems,
    subtotal,
    discountAmount,
    taxableAmount,
    taxLines,
    totalTax,
    grandTotal,
    amountPaid,
    balanceDue,
  };
}

export async function generateSignatureKPdf(
  input: SignatureKPdfInput
): Promise<{ buffer: Buffer; totals: ComputedDocumentTotals }> {
  const currency: PdfCurrency = input.currency ?? 'INR';
  const defaultTaxRate = Number(process.env.SIGNATURE_K_TAX_RATE ?? '0.18');
  const taxRate =
    typeof input.taxRate === 'number'
      ? input.taxRate
      : Number.isFinite(defaultTaxRate)
        ? defaultTaxRate
        : 0.18;

  const totals = calculateDocumentTotals({
    items: input.items,
    discountAmount: input.discountAmount,
    taxRate,
    taxMode: input.taxMode ?? (currency === 'INR' ? 'cgst_sgst' : 'standard'),
    amountPaid: input.amountPaid,
  });

  const isInvoice = input.type === 'invoice';
  const docTitle = isInvoice ? 'TAX INVOICE' : 'QUOTATION';
  const gstin = process.env.SIGNATURE_K_GSTIN?.trim();

  const buffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: `Signature K ${docTitle} - ${input.documentNumber}`,
        Author: 'Signature K Design Studio',
        Subject: input.orderCode
          ? `Order ${input.orderCode} ${docTitle}`
          : docTitle,
        Creator: 'Signature K Billing Engine',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width;
    const margin = 48;
    const contentWidth = pageWidth - margin * 2;

    // 1. Dark Obsidian Header Banner
    doc.rect(0, 0, pageWidth, 118).fill(BRAND_COLORS.obsidian);
    doc.rect(0, 118, pageWidth, 3).fill(BRAND_COLORS.gold);

    doc
      .fillColor(BRAND_COLORS.gold)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('SIGNATURE K', margin, 32, { characterSpacing: 2 });

    doc
      .fillColor(BRAND_COLORS.ivory)
      .font('Helvetica')
      .fontSize(9.5)
      .text('BESPOKE WEDDING ALBUM DESIGN & PRINTING STUDIO', margin, 60, {
        characterSpacing: 0.8,
      });

    if (gstin) {
      doc
        .fillColor('#B8B2A6')
        .fontSize(8.5)
        .text(`GSTIN: ${gstin}`, margin, 78);
    }

    doc
      .fillColor(BRAND_COLORS.gold)
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(docTitle, margin, 34, {
        width: contentWidth,
        align: 'right',
        characterSpacing: 1.5,
      });

    doc
      .fillColor(BRAND_COLORS.ivory)
      .font('Helvetica')
      .fontSize(9.5)
      .text(`No: ${input.documentNumber}`, margin, 60, {
        width: contentWidth,
        align: 'right',
      })
      .text(`Issued: ${input.issueDate}`, margin, 74, {
        width: contentWidth,
        align: 'right',
      });

    if (input.dueDate) {
      doc.text(
        `${isInvoice ? 'Payment Due' : 'Valid Until'}: ${input.dueDate}`,
        margin,
        88,
        { width: contentWidth, align: 'right' }
      );
    }

    // 2. Client & Order Details Grid
    let cursorY = 144;
    const colWidth = (contentWidth - 24) / 2;

    doc
      .fillColor(BRAND_COLORS.goldDark)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(isInvoice ? 'BILLED TO' : 'PREPARED FOR', margin, cursorY, {
        characterSpacing: 1,
      });

    doc
      .fillColor(BRAND_COLORS.goldDark)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('PROJECT SUMMARY', margin + colWidth + 24, cursorY, {
        characterSpacing: 1,
      });

    cursorY += 16;

    doc
      .fillColor(BRAND_COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(input.client.name, margin, cursorY, { width: colWidth });

    let clientY = cursorY + 16;
    doc.font('Helvetica').fontSize(9.5).fillColor(BRAND_COLORS.muted);
    if (input.client.email) {
      doc.text(input.client.email, margin, clientY, { width: colWidth });
      clientY += 14;
    }
    if (input.client.phone) {
      doc.text(input.client.phone, margin, clientY, { width: colWidth });
      clientY += 14;
    }

    let specY = cursorY;
    const specX = margin + colWidth + 24;
    doc.font('Helvetica').fontSize(9.5).fillColor(BRAND_COLORS.ink);

    const specLines: string[] = [];
    if (input.orderCode) specLines.push(`Order Code: ${input.orderCode}`);
    if (input.albumSpecs?.designTier) {
      specLines.push(
        `Design Tier: ${input.albumSpecs.designTier.toUpperCase()}`
      );
    }
    if (input.albumSpecs?.printCollection) {
      specLines.push(`Collection: ${input.albumSpecs.printCollection}`);
    }
    if (input.albumSpecs?.finish || input.albumSpecs?.sizeTier) {
      specLines.push(
        `Finish & Size: ${[input.albumSpecs?.finish, input.albumSpecs?.sizeTier].filter(Boolean).join(' · ')}`
      );
    }
    if (input.albumSpecs?.sheetCount) {
      specLines.push(`Total Sheets: ${input.albumSpecs.sheetCount}`);
    }
    if (input.paymentReference) {
      specLines.push(`Payment Ref: ${input.paymentReference}`);
    }

    for (const line of specLines) {
      doc.text(line, specX, specY, { width: colWidth });
      specY += 14;
    }

    cursorY = Math.max(clientY, specY) + 22;

    // 3. Itemized Pricing Table Header
    const colDescX = margin + 10;
    const colQtyX = margin + 295;
    const colRateX = margin + 345;
    const colAmountX = margin + 425;

    doc.rect(margin, cursorY, contentWidth, 26).fill(BRAND_COLORS.obsidian);
    doc
      .fillColor(BRAND_COLORS.gold)
      .font('Helvetica-Bold')
      .fontSize(8.5);
    doc.text('DESCRIPTION', colDescX, cursorY + 8, { width: 270 });
    doc.text('QTY', colQtyX, cursorY + 8, { width: 42, align: 'right' });
    doc.text('UNIT RATE', colRateX, cursorY + 8, { width: 75, align: 'right' });
    doc.text('AMOUNT', colAmountX, cursorY + 8, {
      width: contentWidth - 435,
      align: 'right',
    });

    cursorY += 26;

    // 4. Itemized Line Items
    for (let i = 0; i < totals.items.length; i += 1) {
      const item = totals.items[i];
      const hasDetails = Boolean(item.details);
      const rowHeight = hasDetails ? 42 : 28;

      if (cursorY + rowHeight > doc.page.height - 170) {
        doc.addPage();
        cursorY = margin;
      }

      if (i % 2 === 1) {
        doc.rect(margin, cursorY, contentWidth, rowHeight).fill(BRAND_COLORS.softRow);
      }

      doc
        .fillColor(BRAND_COLORS.ink)
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(item.description, colDescX, cursorY + 8, { width: 275 });

      if (hasDetails && item.details) {
        doc
          .fillColor(BRAND_COLORS.muted)
          .font('Helvetica')
          .fontSize(8)
          .text(item.details, colDescX, cursorY + 22, { width: 275 });
      }

      doc
        .fillColor(BRAND_COLORS.ink)
        .font('Helvetica')
        .fontSize(9.5)
        .text(String(item.quantity), colQtyX, cursorY + 8, {
          width: 42,
          align: 'right',
        })
        .text(formatPdfMoney(item.unitPrice, currency), colRateX, cursorY + 8, {
          width: 75,
          align: 'right',
        })
        .font('Helvetica-Bold')
        .text(formatPdfMoney(item.lineTotal, currency), colAmountX, cursorY + 8, {
          width: contentWidth - 435,
          align: 'right',
        });

      cursorY += rowHeight;
      doc
        .moveTo(margin, cursorY)
        .lineTo(margin + contentWidth, cursorY)
        .strokeColor(BRAND_COLORS.border)
        .lineWidth(0.5)
        .stroke();
    }

    // 5. Subtotal, Discount & Tax Breakdown
    cursorY += 16;
    const summaryLabelX = margin + 260;
    const summaryValX = margin + 390;
    const summaryValW = contentWidth - 400;

    const renderSummaryRow = (
      label: string,
      value: string,
      bold = false,
      color: string = BRAND_COLORS.ink
    ) => {
      doc
        .fillColor(color)
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(bold ? 10.5 : 9.5)
        .text(label, summaryLabelX, cursorY, { width: 125, align: 'right' })
        .text(value, summaryValX, cursorY, {
          width: summaryValW,
          align: 'right',
        });
      cursorY += bold ? 20 : 16;
    };

    renderSummaryRow('Subtotal', formatPdfMoney(totals.subtotal, currency));
    if (totals.discountAmount > 0) {
      renderSummaryRow(
        'Discount',
        `- ${formatPdfMoney(totals.discountAmount, currency)}`
      );
      renderSummaryRow(
        'Taxable Value',
        formatPdfMoney(totals.taxableAmount, currency)
      );
    }

    for (const taxLine of totals.taxLines) {
      renderSummaryRow(taxLine.label, formatPdfMoney(taxLine.amount, currency));
    }

    cursorY += 4;
    doc
      .rect(summaryLabelX - 10, cursorY - 4, contentWidth - (summaryLabelX - margin) + 10, 26)
      .fill(BRAND_COLORS.obsidian);
    doc
      .fillColor(BRAND_COLORS.gold)
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text('GRAND TOTAL', summaryLabelX, cursorY + 3, {
        width: 125,
        align: 'right',
      })
      .text(formatPdfMoney(totals.grandTotal, currency), summaryValX, cursorY + 3, {
        width: summaryValW,
        align: 'right',
      });
    cursorY += 30;

    if (totals.amountPaid > 0) {
      renderSummaryRow(
        'Amount Paid',
        `- ${formatPdfMoney(totals.amountPaid, currency)}`,
        false,
        '#2E6B38'
      );
      renderSummaryRow(
        'Balance Due',
        formatPdfMoney(totals.balanceDue, currency),
        true,
        BRAND_COLORS.ink
      );
    }

    // 6. Notes & Policy Footer
    const footerY = Math.max(cursorY + 24, doc.page.height - 130);
    doc
      .moveTo(margin, footerY)
      .lineTo(margin + contentWidth, footerY)
      .strokeColor(BRAND_COLORS.gold)
      .lineWidth(1)
      .stroke();

    doc
      .fillColor(BRAND_COLORS.ink)
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('STUDIO TERMS & DATA RETENTION POLICY', margin, footerY + 12);

    const policyText =
      input.notes?.trim() ||
      '50% advance initiates design; remaining 50% is due prior to final print dispatch. Source project media is retained for 30 days post-delivery and permanently deleted thereafter while billing records are archived.';

    doc
      .fillColor(BRAND_COLORS.muted)
      .font('Helvetica')
      .fontSize(8)
      .text(policyText, margin, footerY + 26, { width: contentWidth });

    doc
      .fillColor(BRAND_COLORS.goldDark)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(
        'Signature K Design Studio  |  Thank you for entrusting us with your memories.',
        margin,
        doc.page.height - 52,
        { width: contentWidth, align: 'center' }
      );

    doc.end();
  });

  return { buffer, totals };
}
