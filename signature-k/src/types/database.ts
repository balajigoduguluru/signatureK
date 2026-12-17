import {
  UserRole,
  OrderStatus,
  DesignTier,
  EnquirySource,
  EnquiryStatus,
  RefundStatus,
  NotificationType,
} from './enums';

export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';
export type PaymentProvider = 'razorpay' | 'stripe';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  photographer_id: string;
  status: OrderStatus;
  design_tier: DesignTier;
  print_collection: string;
  finish: string;
  size_tier: string;
  sheet_count: number;
  drive_link: string | null;
  drive_access_ok: boolean;
  designer_name: string | null;
  revisions_used: number;
  revisions_included: number;
  notes: string | null;
  payment_status?: PaymentStatus;
  payment_provider?: PaymentProvider | null;
  payment_reference?: string | null;
  paid_amount?: number;
  paid_at?: string | null;
  delivered_at?: string | null;
  media_deleted_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string;
  source: EnquirySource;
  status: EnquiryStatus;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  created_at: string;
}

export interface RefundRequest {
  id: string;
  order_id: string;
  reason: string;
  status: RefundStatus;
  admin_note: string | null;
  created_at: string;
}

export interface WebhookEvent {
  id: string;
  provider: PaymentProvider;
  event_id: string;
  event_type: string;
  payload_hash: string;
  status: 'processing' | 'processed' | 'ignored' | 'failed';
  order_id: string | null;
  error_message: string | null;
  received_at: string;
  processed_at: string | null;
}

export interface AuditLog {
  id: string;
  actor_type: 'cron' | 'admin' | 'webhook' | 'system';
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
