import { createHash, createHmac, randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { OrderStatus } from '@/types/enums';

const SESSION_SECRET =
  process.env.SESSION_SECRET ??
  'playwright-e2e-session-secret-signature-k-32chars-min';

function base64UrlEncode(value: Buffer | string): string {
  return Buffer.from(value)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/**
 * Mints a real HMAC-SHA256 sk_access_token compatible with Edge middleware (`verifyEdgeAccessToken`).
 */
function mintAccessCookie(params: {
  userId: string;
  role: 'client' | 'admin' | 'superadmin';
  email: string;
}): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1_000);
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: params.userId,
      role: params.role,
      email: params.email,
      sid: randomUUID(),
      typ: 'access',
      iss: 'signature-k',
      iat: now,
      exp: now + 900,
    })
  );
  const signingInput = `${header}.${payload}`;
  const key = createHash('sha256').update(SESSION_SECRET).digest();
  const signature = base64UrlEncode(
    createHmac('sha256', key).update(signingInput).digest()
  );
  return `${signingInput}.${signature}`;
}

interface FunnelOrderState {
  id: string;
  order_code: string;
  photographer_id: string;
  status: OrderStatus;
  design_tier: 'basic' | 'standard' | 'premium';
  print_collection: string;
  finish: string;
  size_tier: string;
  sheet_count: number;
  drive_link: string | null;
  drive_access_ok: boolean;
  revisions_used: number;
  revisions_included: number;
  designer_name: string | null;
  notes: string | null;
  payment_status: 'unpaid' | 'partial' | 'paid' | 'refunded';
  paid_amount: number;
  created_at: string;
  updated_at: string;
  users?: { name: string | null; email: string } | null;
}

const PRICING_FIXTURE = [
  {
    id: 'price-1',
    tier: 'premium',
    collection: 'luxe',
    finish: 'velvet',
    size: '12x36',
    rate: 450,
    is_active: true,
  },
  {
    id: 'price-2',
    tier: 'premium',
    collection: 'luxe',
    finish: 'metallic',
    size: '12x36',
    rate: 520,
    is_active: true,
  },
  {
    id: 'price-3',
    tier: 'standard',
    collection: 'classic',
    finish: 'matte',
    size: '12x18',
    rate: 250,
    is_active: true,
  },
];

async function installFunnelApiMocks(
  page: Page,
  state: {
    activeUser: { id: string; role: 'client' | 'admin' | 'superadmin'; email: string; name: string } | null;
    orders: FunnelOrderState[];
    enquiries: Array<{ id: string; name: string; message: string }>;
  }
) {
  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const pathname = url.pathname;
    const method = req.method().toUpperCase();

    if (pathname === '/api/pricing' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: PRICING_FIXTURE }),
      });
      return;
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      if (!state.activeUser) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: 'Unauthorized' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { user: state.activeUser },
        }),
      });
      return;
    }

    if (pathname === '/api/enquiries' && method === 'POST') {
      const payload = req.postDataJSON() as { name: string; email?: string; message: string };
      const enquiry = {
        id: `enq-${state.enquiries.length + 1}`,
        name: payload.name,
        message: payload.message,
      };
      state.enquiries.push(enquiry);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: enquiry }),
      });
      return;
    }

    if (pathname === '/api/orders' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: state.orders }),
      });
      return;
    }

    if (pathname === '/api/orders' && method === 'POST') {
      const body = req.postDataJSON() as {
        design_tier: 'basic' | 'standard' | 'premium';
        print_collection: string;
        finish: string;
        size_tier: string;
        sheet_count: number;
        drive_link: string;
      };
      const created: FunnelOrderState = {
        id: '00000000-0000-4000-8000-000000009001',
        order_code: 'SK-2026-9001',
        photographer_id: state.activeUser?.id ?? 'client-e2e-1',
        status: 'awaiting_design',
        design_tier: body.design_tier,
        print_collection: body.print_collection,
        finish: body.finish,
        size_tier: body.size_tier,
        sheet_count: body.sheet_count,
        drive_link: body.drive_link,
        drive_access_ok: true,
        revisions_used: 0,
        revisions_included: body.design_tier === 'premium' ? 12 : body.design_tier === 'standard' ? 6 : 2,
        designer_name: null,
        notes: null,
        payment_status: 'unpaid',
        paid_amount: 0,
        created_at: '2026-12-16T08:00:00.000Z',
        updated_at: '2026-12-16T08:00:00.000Z',
        users: {
          name: state.activeUser?.name ?? 'Aarav Studio',
          email: state.activeUser?.email ?? 'aarav@studio.test',
        },
      };
      state.orders.unshift(created);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: created }),
      });
      return;
    }

    if (pathname === '/api/admin/orders' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: state.orders }),
      });
      return;
    }

    const adminOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)$/);
    if (adminOrderMatch) {
      const targetId = decodeURIComponent(adminOrderMatch[1]);
      const idx = state.orders.findIndex((o) => o.id === targetId);
      if (idx === -1) {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: 'Order not found' }),
        });
        return;
      }

      if (method === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.orders[idx] }),
        });
        return;
      }

      if (method === 'PATCH') {
        const patch = req.postDataJSON() as Partial<FunnelOrderState>;
        state.orders[idx] = {
          ...state.orders[idx],
          ...patch,
          updated_at: new Date().toISOString(),
        };
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: state.orders[idx] }),
        });
        return;
      }
    }

    await route.continue();
  });
}

async function setAuthCookie(
  context: BrowserContext,
  baseURL: string,
  user: { userId: string; role: 'client' | 'admin' | 'superadmin'; email: string }
) {
  const parsed = new URL(baseURL);
  const token = mintAccessCookie(user);
  await context.addCookies([
    {
      name: 'sk_access_token',
      value: token,
      domain: parsed.hostname,
      path: '/',
      httpOnly: true,
      sameSite: 'Strict',
    },
  ]);
}

test.describe('Critical Funnel: Pricing Calculator -> Upload -> Order Placement -> Admin Pipeline', () => {
  test('completes end-to-end customer quote/order creation and admin pipeline processing', async ({
    page,
    context,
    baseURL,
  }) => {
    const resolvedBaseUrl = baseURL ?? 'http://127.0.0.1:3000';

    const state = {
      activeUser: null as {
        id: string;
        role: 'client' | 'admin' | 'superadmin';
        email: string;
        name: string;
      } | null,
      orders: [] as FunnelOrderState[],
      enquiries: [] as Array<{ id: string; name: string; message: string }>,
    };

    await installFunnelApiMocks(page, state);

    // ------------------------------------------------------------------
    // Step 1: Pricing Calculator configuration + unit/currency toggle
    // ------------------------------------------------------------------
    await page.goto('/pricing');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Select Premium tier & adjust spread slider to 40 sheets
    await page.getByLabel('Album Design Tier').selectOption('premium');
    const slider = page.getByLabel('Spreads (Sheets)');
    await slider.fill('40');

    // Verify 40 * 450 = ₹18,000 before switching currency
    await expect(page.getByText('₹18,000')).toBeVisible();

    // Toggle unit to cm and verify dimensions update accurately (12 × 36 in -> 30.5 × 91.4 cm)
    await page.getByRole('button', { name: 'cm', exact: true }).click();
    await expect(page.getByRole('button', { name: /30\.5 × 91\.4 cm/i })).toBeVisible();

    // Toggle currency to USD and restore INR before continuing
    await page.getByRole('button', { name: '$ USD', exact: true }).click();
    await expect(page.getByText('$212')).toBeVisible();
    await page.getByRole('button', { name: '₹ INR', exact: true }).click();

    // Follow "Request Official Quote" CTA into /upload with query parameters
    const quoteLink = page.getByRole('link', { name: /Request Official Quote/i });
    await expect(quoteLink).toHaveAttribute('href', /\/upload\?tier=premium.*sheets=40/);
    await quoteLink.click();
    await expect(page).toHaveURL(/\/upload\?tier=premium/);

    // ------------------------------------------------------------------
    // Step 2: Guest Drive Link Upload pre-filled from Pricing Calculator
    // ------------------------------------------------------------------
    await expect(page.getByText('Not signed in — this will be sent as a quote request.')).toBeVisible();
    await expect(page.locator('#designTier')).toHaveValue('premium');
    await expect(page.locator('#printCollection')).toHaveValue('luxe');
    await expect(page.locator('#sizeTier')).toHaveValue('12x36');
    await expect(page.locator('#sheetCount')).toHaveValue('40');

    await page.locator('#name').fill('Aarav Mehta');
    await page.locator('#email').fill('aarav@studio.test');
    await page
      .locator('#driveLink')
      .fill('https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQr');
    await page.locator('#notes').fill('Warm editorial skin tones, minimal borders.');
    await page.getByRole('button', { name: /Submit Google Drive Link/i }).click();

    await expect(page.getByRole('heading', { name: 'Project Submitted!' })).toBeVisible();
    expect(state.enquiries).toHaveLength(1);
    expect(state.enquiries[0].message).toContain('premium / luxe /');

    // ------------------------------------------------------------------
    // Step 3: Authenticated Client Portal Order Placement (/portal/orders)
    // ------------------------------------------------------------------
    state.activeUser = {
      id: 'client-e2e-1',
      role: 'client',
      email: 'aarav@studio.test',
      name: 'Aarav Studio',
    };
    await setAuthCookie(context, resolvedBaseUrl, {
      userId: state.activeUser.id,
      role: 'client',
      email: state.activeUser.email,
    });

    await page.goto('/portal/orders');
    await expect(page.getByRole('heading', { name: 'My Orders' })).toBeVisible();

    await page.locator('#design_tier').selectOption('premium');
    await page.locator('#print_collection').selectOption('luxe');
    await page.locator('#finish').selectOption('metallic');
    await page.locator('#size_tier').selectOption('12x36');
    await page.locator('#sheet_count').fill('40');
    await page
      .locator('#drive_link')
      .fill('https://drive.google.com/drive/folders/1WeddingRawAssetsFolder');

    await page.getByRole('button', { name: /Place order/i }).click();

    await expect(page.getByText(/Order SK-2026-9001 placed successfully\./i)).toBeVisible();
    await expect(page.getByRole('cell', { name: /SK-2026-9001/ })).toBeVisible();

    // ------------------------------------------------------------------
    // Step 4: Admin Pipeline Verification & Workflow Progression
    // ------------------------------------------------------------------
    state.activeUser = {
      id: 'admin-e2e-1',
      role: 'admin',
      email: 'ops@signaturek.com',
      name: 'Studio Ops',
    };
    await setAuthCookie(context, resolvedBaseUrl, {
      userId: state.activeUser.id,
      role: 'admin',
      email: state.activeUser.email,
    });

    await page.goto('/admin/orders');
    await expect(page.getByRole('heading', { name: 'Orders Pipeline' })).toBeVisible();

    const pipelineOrderLink = page.getByRole('link', { name: 'SK-2026-9001' });
    await expect(pipelineOrderLink).toBeVisible();
    await pipelineOrderLink.click();

    await expect(page).toHaveURL('/admin/orders/00000000-0000-4000-8000-000000009001');
    await expect(page.getByRole('heading', { name: 'Order SK-2026-9001' })).toBeVisible();

    // Assign Designer
    const designerInput = page.getByPlaceholder('Designer name');
    await designerInput.fill('Riya Kapoor');
    await page
      .locator('div.bg-white')
      .filter({ hasText: 'Assign Designer' })
      .getByRole('button', { name: 'Save' })
      .click();
    await expect(page.getByText('Designer updated.')).toBeVisible();

    // Save Internal Notes
    const notesBox = page.getByPlaceholder('Add internal notes about this order...');
    await notesBox.fill('RAW color profile checked; metallic spreads queued.');
    await page.getByRole('button', { name: 'Save Notes' }).click();
    await expect(page.getByText('Notes saved.')).toBeVisible();

    // Advance Order Status to In Design
    const statusCard = page.locator('div.bg-white').filter({ hasText: 'Update Status' });
    await statusCard.locator('select').selectOption('in_design');
    await statusCard.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Order status updated to In Design.')).toBeVisible();
  });
});
