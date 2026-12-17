import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { logger } from '@/lib/observability/logger';
import type { Order } from '@/types/database';

export const DEFAULT_RETENTION_DAYS = 30;

export interface RetentionAuditEntry {
  actor_type: 'cron' | 'admin' | 'system';
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
}

export interface RetentionRunOptions {
  now?: Date;
  retentionDays?: number;
  dryRun?: boolean;
  actorType?: 'cron' | 'admin' | 'system';
  actorId?: string | null;
}

export interface RetentionOrderResult {
  orderId: string;
  orderCode: string;
  status: 'purged' | 'would_purge' | 'failed';
  storageDeleted: boolean;
  error?: string;
}

export interface RetentionRunSummary {
  dryRun: boolean;
  retentionDays: number;
  cutoffIso: string;
  scanned: number;
  purgedCount: number;
  failedCount: number;
  preservedAccountingRecords: true;
  results: RetentionOrderResult[];
}

export interface RetentionStoreAdapter {
  findDeliveredOrdersPendingPurge(cutoffIso: string): Promise<Order[]>;
  deleteManagedMedia?(driveLink: string): Promise<boolean>;
  purgeOrderMediaFields(orderId: string, deletedAtIso: string): Promise<void>;
  insertAuditLog(entry: RetentionAuditEntry): Promise<void>;
  notifyClient?(params: {
    userId: string;
    title: string;
    message: string;
  }): Promise<void>;
}

export function calculateRetentionCutoff(
  now: Date = new Date(),
  retentionDays: number = DEFAULT_RETENTION_DAYS
): Date {
  const ms = retentionDays * 24 * 60 * 60 * 1_000;
  return new Date(now.getTime() - ms);
}

export function isOrderEligibleForMediaPurge(
  order: Pick<Order, 'status' | 'drive_link' | 'media_deleted_at' | 'delivered_at' | 'updated_at'>,
  cutoffDate: Date
): boolean {
  if (order.status !== 'delivered') return false;
  if (order.media_deleted_at) return false;
  if (!order.drive_link) return false;

  const anchorIso = order.delivered_at ?? order.updated_at;
  const anchorMs = new Date(anchorIso).getTime();
  if (!Number.isFinite(anchorMs)) return false;

  return anchorMs <= cutoffDate.getTime();
}

export function extractManagedStorageLocation(
  mediaUrl: string
): { bucket: string; path: string } | null {
  if (mediaUrl.startsWith('storage://')) {
    const rest = mediaUrl.slice('storage://'.length);
    const slashIdx = rest.indexOf('/');
    if (slashIdx > 0) {
      return {
        bucket: rest.slice(0, slashIdx),
        path: rest.slice(slashIdx + 1),
      };
    }
  }

  try {
    const parsed = new URL(mediaUrl);
    const match = parsed.pathname.match(
      /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/
    );
    if (match) {
      return {
        bucket: decodeURIComponent(match[1]),
        path: decodeURIComponent(match[2]),
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function createSupabaseRetentionStore(
  supabase: SupabaseClient
): RetentionStoreAdapter {
  return {
    async findDeliveredOrdersPendingPurge(cutoffIso: string) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('status', 'delivered')
        .is('media_deleted_at', null)
        .not('drive_link', 'is', null)
        .or(
          `delivered_at.lte.${cutoffIso},and(delivered_at.is.null,updated_at.lte.${cutoffIso})`
        )
        .order('updated_at', { ascending: true });

      if (error) {
        throw new Error(
          `Failed to query orders eligible for 30-day retention purge: ${error.message}`
        );
      }

      return (data ?? []) as Order[];
    },

    async deleteManagedMedia(driveLink: string) {
      const target = extractManagedStorageLocation(driveLink);
      if (!target) {
        return false;
      }
      const { error } = await supabase.storage
        .from(target.bucket)
        .remove([target.path]);
      if (error) {
        throw new Error(`Storage deletion failed: ${error.message}`);
      }
      return true;
    },

    async purgeOrderMediaFields(orderId: string, deletedAtIso: string) {
      // Purges ONLY source media fields while strictly preserving order codes,
      // pricing specs, payment references, paid_amount, quotations, and webhook ledger rows.
      const { error } = await supabase
        .from('orders')
        .update({
          drive_link: null,
          drive_access_ok: false,
          media_deleted_at: deletedAtIso,
        })
        .eq('id', orderId)
        .eq('status', 'delivered')
        .is('media_deleted_at', null);

      if (error) {
        throw new Error(`Order media purge failed: ${error.message}`);
      }
    },

    async insertAuditLog(entry: RetentionAuditEntry) {
      const { error } = await supabase.from('audit_logs').insert({
        actor_type: entry.actor_type,
        actor_id: entry.actor_id,
        action: entry.action,
        resource_type: entry.resource_type,
        resource_id: entry.resource_id,
        details: entry.details,
      });

      if (error) {
        logger.error(
          { event: 'retention.audit_log_failed', err: error.message },
          'Failed to write retention audit log'
        );
      }
    },

    async notifyClient({ userId, title, message }) {
      await supabase.from('notifications').insert({
        user_id: userId,
        title,
        message,
        type: 'order_update',
      });
    },
  };
}

export async function runMediaRetentionSweep(
  store: RetentionStoreAdapter,
  options: RetentionRunOptions = {}
): Promise<RetentionRunSummary> {
  const now = options.now ?? new Date();
  const retentionDays = options.retentionDays ?? DEFAULT_RETENTION_DAYS;
  const dryRun = Boolean(options.dryRun);
  const actorType = options.actorType ?? 'cron';
  const actorId = options.actorId ?? 'daily-media-retention';

  const cutoffDate = calculateRetentionCutoff(now, retentionDays);
  const cutoffIso = cutoffDate.toISOString();
  const nowIso = now.toISOString();

  const candidates = await store.findDeliveredOrdersPendingPurge(cutoffIso);
  const eligible = candidates.filter((order) =>
    isOrderEligibleForMediaPurge(order, cutoffDate)
  );

  const results: RetentionOrderResult[] = [];
  let purgedCount = 0;
  let failedCount = 0;

  for (const order of eligible) {
    if (dryRun) {
      results.push({
        orderId: order.id,
        orderCode: order.order_code,
        status: 'would_purge',
        storageDeleted: false,
      });
      continue;
    }

    try {
      let storageDeleted = false;
      if (order.drive_link && store.deleteManagedMedia) {
        storageDeleted = await store.deleteManagedMedia(order.drive_link);
      }

      const purgedLinkDigest = order.drive_link
        ? createHash('sha256').update(order.drive_link).digest('hex').slice(0, 16)
        : null;

      await store.purgeOrderMediaFields(order.id, nowIso);

      await store.insertAuditLog({
        actor_type: actorType,
        actor_id: actorId,
        action: 'media_retention.purged',
        resource_type: 'order',
        resource_id: order.id,
        details: {
          order_code: order.order_code,
          photographer_id: order.photographer_id,
          delivered_at: order.delivered_at ?? order.updated_at,
          purged_at: nowIso,
          retention_days: retentionDays,
          purged_media_digest: purgedLinkDigest,
          storage_deleted: storageDeleted,
          accounting_records_preserved: true,
          preserved_fields: [
            'order_code',
            'sheet_count',
            'payment_status',
            'payment_provider',
            'payment_reference',
            'paid_amount',
            'quotations',
            'webhook_events',
          ],
        },
      });

      if (store.notifyClient) {
        await store.notifyClient({
          userId: order.photographer_id,
          title: `30-day media retention completed for ${order.order_code}`,
          message:
            'Your project media links were permanently removed 30 days after delivery per Signature K policy. Your order and billing records remain archived.',
        });
      }

      purgedCount += 1;
      results.push({
        orderId: order.id,
        orderCode: order.order_code,
        status: 'purged',
        storageDeleted,
      });
    } catch (err) {
      failedCount += 1;
      const errorMessage =
        err instanceof Error ? err.message : 'Unknown retention error';
      await store.insertAuditLog({
        actor_type: actorType,
        actor_id: actorId,
        action: 'media_retention.failed',
        resource_type: 'order',
        resource_id: order.id,
        details: {
          order_code: order.order_code,
          error: errorMessage,
        },
      });
      results.push({
        orderId: order.id,
        orderCode: order.order_code,
        status: 'failed',
        storageDeleted: false,
        error: errorMessage,
      });
    }
  }

  if (!dryRun) {
    await store.insertAuditLog({
      actor_type: actorType,
      actor_id: actorId,
      action: 'media_retention.run_completed',
      resource_type: 'system',
      resource_id: null,
      details: {
        retention_days: retentionDays,
        cutoff_iso: cutoffIso,
        scanned: eligible.length,
        purged_count: purgedCount,
        failed_count: failedCount,
        accounting_records_preserved: true,
      },
    });
  }

  logger.info(
    {
      event: 'retention.sweep_completed',
      dryRun,
      scanned: eligible.length,
      purgedCount,
      failedCount,
    },
    '30-day media retention sweep finished'
  );

  return {
    dryRun,
    retentionDays,
    cutoffIso,
    scanned: eligible.length,
    purgedCount,
    failedCount,
    preservedAccountingRecords: true,
    results,
  };
}
