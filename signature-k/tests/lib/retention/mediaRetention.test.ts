import { describe, expect, it } from 'vitest';
import {
  calculateRetentionCutoff,
  extractManagedStorageLocation,
  isOrderEligibleForMediaPurge,
  runMediaRetentionSweep,
  type RetentionAuditEntry,
  type RetentionStoreAdapter,
} from '@/lib/retention/mediaRetention';
import type { Order } from '@/types/database';

function makeDeliveredOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '00000000-0000-0000-0000-000000000201',
    order_code: 'SKM1025',
    photographer_id: 'client-1',
    status: 'delivered',
    design_tier: 'standard',
    print_collection: 'Velvet',
    finish: 'Silk',
    size_tier: '12x30',
    sheet_count: 25,
    drive_link: 'https://drive.google.com/drive/folders/client-media-xyz',
    drive_access_ok: true,
    designer_name: 'Kiran',
    revisions_used: 2,
    revisions_included: 8,
    notes: 'Delivered safely',
    payment_status: 'paid',
    payment_provider: 'razorpay',
    payment_reference: 'pay_ABC123',
    paid_amount: 9500,
    paid_at: '2026-10-01T10:00:00Z',
    delivered_at: '2026-10-15T10:00:00Z',
    media_deleted_at: null,
    created_at: '2026-10-01T09:00:00Z',
    updated_at: '2026-10-15T10:00:00Z',
    ...overrides,
  };
}

describe('30-Day Media Retention Cron Policy', () => {
  it('identifies only delivered orders older than 30 days with active media links', () => {
    const now = new Date('2026-12-16T02:00:00Z');
    const cutoff = calculateRetentionCutoff(now, 30);

    const expiredOrder = makeDeliveredOrder({
      delivered_at: '2026-11-10T00:00:00Z',
    });
    const recentOrder = makeDeliveredOrder({
      id: 'order-recent',
      delivered_at: '2026-12-05T00:00:00Z',
    });
    const activeOrder = makeDeliveredOrder({
      id: 'order-active',
      status: 'printing',
      delivered_at: '2026-10-01T00:00:00Z',
    });
    const alreadyPurged = makeDeliveredOrder({
      id: 'order-purged',
      media_deleted_at: '2026-12-01T00:00:00Z',
      drive_link: null,
    });

    expect(isOrderEligibleForMediaPurge(expiredOrder, cutoff)).toBe(true);
    expect(isOrderEligibleForMediaPurge(recentOrder, cutoff)).toBe(false);
    expect(isOrderEligibleForMediaPurge(activeOrder, cutoff)).toBe(false);
    expect(isOrderEligibleForMediaPurge(alreadyPurged, cutoff)).toBe(false);
  });

  it('extracts Supabase managed storage bucket/path when applicable', () => {
    expect(
      extractManagedStorageLocation(
        'https://xyz.supabase.co/storage/v1/object/public/client-media/SKM1025/photos.zip'
      )
    ).toEqual({ bucket: 'client-media', path: 'SKM1025/photos.zip' });

    expect(
      extractManagedStorageLocation('storage://albums/SKM1025/raw.zip')
    ).toEqual({ bucket: 'albums', path: 'SKM1025/raw.zip' });

    expect(
      extractManagedStorageLocation('https://drive.google.com/drive/folders/abc')
    ).toBeNull();
  });

  it('purges media links and writes audit logs while preserving accounting records', async () => {
    const expiredOrder = makeDeliveredOrder({
      id: 'ord-expired',
      order_code: 'SKM1025',
      delivered_at: '2026-11-01T00:00:00Z',
      drive_link: 'https://xyz.supabase.co/storage/v1/object/public/client-media/SKM1025/raw.zip',
      paid_amount: 9500,
      payment_reference: 'pay_ABC123',
    });
    const recentOrder = makeDeliveredOrder({
      id: 'ord-recent',
      order_code: 'SKM1099',
      delivered_at: '2026-12-10T00:00:00Z',
    });

    const dbOrders = new Map<string, Order>([
      [expiredOrder.id, { ...expiredOrder }],
      [recentOrder.id, { ...recentOrder }],
    ]);
    const deletedStorageLinks: string[] = [];
    const auditLogs: RetentionAuditEntry[] = [];
    const notifications: Array<{ userId: string; title: string; message: string }> = [];

    const store: RetentionStoreAdapter = {
      async findDeliveredOrdersPendingPurge() {
        return [...dbOrders.values()];
      },
      async deleteManagedMedia(driveLink) {
        deletedStorageLinks.push(driveLink);
        return true;
      },
      async purgeOrderMediaFields(orderId, deletedAtIso) {
        const order = dbOrders.get(orderId)!;
        order.drive_link = null;
        order.drive_access_ok = false;
        order.media_deleted_at = deletedAtIso;
      },
      async insertAuditLog(entry) {
        auditLogs.push(entry);
      },
      async notifyClient(payload) {
        notifications.push(payload);
      },
    };

    const summary = await runMediaRetentionSweep(store, {
      now: new Date('2026-12-16T02:00:00Z'),
      retentionDays: 30,
      actorType: 'cron',
      actorId: 'daily-media-retention',
    });

    expect(summary.scanned).toBe(1);
    expect(summary.purgedCount).toBe(1);
    expect(summary.failedCount).toBe(0);
    expect(summary.preservedAccountingRecords).toBe(true);
    expect(deletedStorageLinks).toHaveLength(1);

    // Media fields purged
    const updatedExpired = dbOrders.get('ord-expired')!;
    expect(updatedExpired.drive_link).toBeNull();
    expect(updatedExpired.drive_access_ok).toBe(false);
    expect(updatedExpired.media_deleted_at).toBe('2026-12-16T02:00:00.000Z');

    // Accounting records strictly preserved
    expect(updatedExpired.order_code).toBe('SKM1025');
    expect(updatedExpired.paid_amount).toBe(9500);
    expect(updatedExpired.payment_reference).toBe('pay_ABC123');
    expect(updatedExpired.payment_status).toBe('paid');

    // Recent delivered order untouched
    expect(dbOrders.get('ord-recent')!.drive_link).not.toBeNull();
    expect(dbOrders.get('ord-recent')!.media_deleted_at).toBeNull();

    // Audit trail created for both order purge and batch completion
    expect(auditLogs.map((a) => a.action)).toEqual([
      'media_retention.purged',
      'media_retention.run_completed',
    ]);
    expect(notifications).toHaveLength(1);
  });
});
