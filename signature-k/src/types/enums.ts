export type UserRole = 'client' | 'admin' | 'superadmin';
export type OrderStatus = 'awaiting_design' | 'in_design' | 'review' | 'revision_requested' | 'approved' | 'printing' | 'quality_check' | 'dispatched' | 'delivered';
export type DesignTier = 'basic' | 'standard' | 'premium';
export type EnquirySource = 'website' | 'whatsapp' | 'referral';
export type EnquiryStatus = 'new' | 'contacted' | 'converted' | 'closed';
export type RefundStatus = 'pending' | 'approved' | 'rejected';
export type NotificationType = 'order_update' | 'revision_request' | 'quotation' | 'refund_update' | 'general';

export const DESIGN_TIER_REVISIONS = {
  basic: 5,
  standard: 8,
  premium: 12
} as const;
