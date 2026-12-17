// Typed client helpers for the admin API surface under /api/admin/*.
// Every helper hits a real, existing admin route and surfaces user-readable
// errors when the request fails.

import type { Order as DbOrder, Enquiry, RefundRequest } from "@/types/database";
import type { OrderStatus, UserRole } from "@/types/enums";
import { apiFetch } from "./http";

export type { OrderStatus };

/** A row from the orders table, joined with the photographer's name/email. */
export interface AdminOrder extends DbOrder {
  users?: { name: string | null; email: string } | null;
}

/** A row from public.users exposed to the admin customer list. */
export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
}

/** Display shape for the admin Command Center recent-orders table. */
export interface Order {
  id: string;
  orderCode: string;
  client: string;
  status: OrderStatus;
  amount: number | null;
  date: string;
}

export interface DashboardKPI {
  label: string;
  value: number;
  trend: string;
  isPositive: boolean;
  type: "currency" | "number";
}

interface AnalyticsData {
  orders: number;
  users: number;
  enquiries: number;
}

interface AdminOrderRow {
  id: string;
  order_code: string;
  status: OrderStatus;
  created_at: string;
  users?: { name: string | null; email: string } | null;
}

/* -------------------------------------------------------------------------- */
/* Orders                                                                      */
/* -------------------------------------------------------------------------- */

export async function getOrders(options?: { status?: OrderStatus }): Promise<AdminOrder[]> {
  const query = options?.status ? `?status=${encodeURIComponent(options.status)}` : "";
  const data = await apiFetch<AdminOrder[]>(`/api/admin/orders${query}`);
  return data ?? [];
}

/** Loads a single order by id (GET /api/admin/orders/[id]). */
export async function getOrderById(id: string): Promise<AdminOrder | null> {
  try {
    return await apiFetch<AdminOrder>(`/api/admin/orders/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

export interface UpdateOrderInput {
  status?: OrderStatus;
  designer_name?: string;
  notes?: string;
}

export async function updateOrder(id: string, input: UpdateOrderInput): Promise<AdminOrder> {
  return apiFetch<AdminOrder>(`/api/admin/orders/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export interface RefundDecisionInput {
  status: "approved" | "rejected";
  admin_note?: string;
}

/** Acts on the pending refund request for an order (approve / reject). */
export async function decideRefund(id: string, input: RefundDecisionInput): Promise<RefundRequest> {
  return apiFetch<RefundRequest>(`/api/admin/orders/${id}/refund`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/* -------------------------------------------------------------------------- */
/* Enquiries                                                                   */
/* -------------------------------------------------------------------------- */

export type { Enquiry };

export type EnquiryStatus = Enquiry["status"];

export async function getEnquiries(): Promise<Enquiry[]> {
  const data = await apiFetch<Enquiry[]>("/api/admin/enquiries");
  return data ?? [];
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus): Promise<Enquiry> {
  return apiFetch<Enquiry>(`/api/admin/enquiries/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

/* -------------------------------------------------------------------------- */
/* Users (client management)                                                   */
/* -------------------------------------------------------------------------- */

export async function getUsers(): Promise<AdminUser[]> {
  const data = await apiFetch<AdminUser[]>("/api/admin/users");
  return data ?? [];
}

/* -------------------------------------------------------------------------- */
/* Shared display helpers                                                      */
/* -------------------------------------------------------------------------- */

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_design: "Awaiting Design",
  in_design: "In Design",
  review: "In Review",
  revision_requested: "Revision Requested",
  approved: "Approved",
  printing: "Printing",
  quality_check: "Quality Check",
  dispatched: "Dispatched",
  delivered: "Delivered",
};

export const ORDER_STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  awaiting_design: "bg-status-neutral-bg text-status-neutral-fg border-status-neutral-border",
  in_design: "bg-status-info-bg text-status-info-fg border-status-info-border",
  review: "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
  revision_requested: "bg-status-warning-bg text-status-warning-fg border-status-warning-border",
  approved: "bg-status-info-bg text-status-info-fg border-status-info-border",
  printing: "bg-status-info-bg text-status-info-fg border-status-info-border",
  quality_check: "bg-status-info-bg text-status-info-fg border-status-info-border",
  dispatched: "bg-status-success-bg text-status-success-fg border-status-success-border",
  delivered: "bg-status-success-bg text-status-success-fg border-status-success-border",
};

export function formatDesignTier(tier: string): string {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* -------------------------------------------------------------------------- */
/* Admin Command Center (dashboard)                                            */
/* -------------------------------------------------------------------------- */

export async function getAdminKPIs(): Promise<DashboardKPI[]> {
  const data = await apiFetch<AnalyticsData>("/api/admin/analytics");
  return [
    { label: "Total Orders", value: data.orders ?? 0, trend: "—", isPositive: true, type: "number" },
    { label: "Photographers", value: data.users ?? 0, trend: "—", isPositive: true, type: "number" },
    { label: "New Enquiries", value: data.enquiries ?? 0, trend: "—", isPositive: true, type: "number" },
  ];
}

export async function getRecentOrders(): Promise<Order[]> {
  const rows = await apiFetch<AdminOrderRow[]>("/api/admin/orders");
  return (rows ?? []).map((row) => ({
    id: row.id,
    orderCode: row.order_code,
    client: row.users?.name || row.users?.email || "Unknown client",
    status: row.status,
    amount: null,
    date: formatDateTime(row.created_at),
  }));
}
