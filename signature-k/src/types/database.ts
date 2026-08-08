import { UserRole, OrderStatus, DesignTier, EnquirySource, EnquiryStatus, RefundStatus, NotificationType } from './enums';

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
  drive_link: string;
  drive_access_ok: boolean;
  designer_name: string | null;
  revisions_used: number;
  revisions_included: number;
  notes: string | null;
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
