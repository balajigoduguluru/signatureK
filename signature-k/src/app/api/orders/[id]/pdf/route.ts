import { NextRequest, NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/handler';
import { requireAuthenticatedActor } from '@/lib/auth/serverAuth';
import { generateSignatureKPdf, type PdfCurrency, type PdfDocumentType } from '@/lib/pdf/generator';
import { createClient } from '@/lib/supabase/server';
import { AuthorizationError, NotFoundError } from '@/lib/utils/errors';

const DEFAULT_TIER_RATES: Record<string, number> = {
  basic: 150,
  standard: 250,
  premium: 400,
};

const USD_EXCHANGE_RATE = 84;

export const GET = withApiHandler<{ id: string }>(
  async (request: NextRequest, { params }) => {
    const { id } = await params;
    const actor = await requireAuthenticatedActor(request);
    const supabase = await createClient();

    const searchParams = request.nextUrl.searchParams;
    const rawType = searchParams.get('type');
    const docType: PdfDocumentType = rawType === 'invoice' ? 'invoice' : 'quotation';
    const rawCurrency = searchParams.get('currency');
    const currency: PdfCurrency = rawCurrency === 'USD' ? 'USD' : 'INR';

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .single();

    if (orderError || !order) {
      throw new NotFoundError('Order not found');
    }

    if (actor.role !== 'admin' && order.photographer_id !== actor.id) {
      throw new AuthorizationError('You do not have access to this order PDF');
    }

    const [{ data: clientProfile }, { data: pricingRow }] = await Promise.all([
      supabase
        .from('users')
        .select('name, email, phone')
        .eq('id', order.photographer_id)
        .single(),
      supabase
        .from('pricing')
        .select('rate')
        .eq('is_active', true)
        .eq('tier', order.design_tier)
        .eq('collection', order.print_collection)
        .eq('finish', order.finish)
        .eq('size', order.size_tier)
        .limit(1)
        .maybeSingle(),
    ]);

    const inrSheetRate =
      typeof pricingRow?.rate === 'number'
        ? pricingRow.rate
        : DEFAULT_TIER_RATES[order.design_tier] ?? 200;

    const unitRate =
      currency === 'USD'
        ? Number((inrSheetRate / USD_EXCHANGE_RATE).toFixed(2))
        : inrSheetRate;

    const issueDate = new Date().toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1_000)
      .toISOString()
      .slice(0, 10);

    const prefix = docType === 'invoice' ? 'INV' : 'QTN';
    const documentNumber = `${prefix}-${order.order_code}`;

    const amountPaidInr = Number(order.paid_amount ?? 0);
    const amountPaid =
      currency === 'USD'
        ? Number((amountPaidInr / USD_EXCHANGE_RATE).toFixed(2))
        : amountPaidInr;

    const { buffer, totals } = await generateSignatureKPdf({
      type: docType,
      documentNumber,
      issueDate,
      dueDate,
      orderCode: order.order_code,
      currency,
      amountPaid,
      paymentReference: order.payment_reference ?? null,
      client: {
        name: clientProfile?.name ?? 'Valued Client',
        email: clientProfile?.email ?? null,
        phone: clientProfile?.phone ?? null,
      },
      albumSpecs: {
        designTier: order.design_tier,
        printCollection: order.print_collection,
        finish: order.finish,
        sizeTier: order.size_tier,
        sheetCount: order.sheet_count,
        revisionsIncluded: order.revisions_included,
      },
      items: [
        {
          description: `Bespoke Album Design & Print (${order.print_collection})`,
          details: `Tier: ${order.design_tier} | Finish: ${order.finish} | Size: ${order.size_tier}`,
          quantity: order.sheet_count,
          unitPrice: unitRate,
        },
        {
          description: `Revision Allowance (${order.revisions_included} complimentary changes)`,
          details: 'Included studio design refinement package',
          quantity: 1,
          unitPrice: 0,
        },
      ],
      notes: order.notes ?? null,
    });

    // Record generated document metadata on quotations table when possible
    if (actor.role === 'admin') {
      await supabase.from('quotations').upsert(
        {
          order_id: order.id,
          quote_number: documentNumber,
          document_type: docType,
          currency,
          subtotal: totals.subtotal,
          tax_amount: totals.totalTax,
          total_amount: totals.grandTotal,
          pdf_url: `/api/orders/${order.id}/pdf?type=${docType}`,
          status: order.payment_status === 'paid' ? 'accepted' : 'pending',
        },
        { onConflict: 'quote_number' }
      );
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="SignatureK-${documentNumber}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  },
  { rateLimit: 'quote', routeName: 'orders.pdf' }
);
