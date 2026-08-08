// Typed fetch helpers for the customer (photographer) portal.
// These wrap the real, auth-guarded API routes under /api/* and surface
// user-readable errors instead of raw status codes.

import type { Notification, Order, User } from "@/types/database";
import type { CreateOrderRequest, RevisionRequest } from "@/types/api";
import { apiGet, apiSend, readApiError } from "./http";

interface MeEnvelope {
  success: boolean;
  data?: { user: User };
  error?: string | null;
}

/** Current user profile from `/api/auth/me` (wraps `data.user`). */
export async function getCurrentUser(): Promise<User> {
  const res = await fetch("/api/auth/me", { cache: "no-store" });
  const body = (await res.json().catch(() => null)) as MeEnvelope | null;
  if (!res.ok || !body?.success || !body.data?.user) {
    throw new Error(body?.error || (await readApiError(res)));
  }
  return body.data.user;
}

/** All orders belonging to the signed-in user (newest first). */
export async function listOrders(): Promise<Order[]> {
  return apiGet<Order[]>("/api/orders");
}

/** A single order owned by the signed-in user. */
export async function getOrder(id: string): Promise<Order> {
  return apiGet<Order>(`/api/orders/${encodeURIComponent(id)}`);
}

/** Create a new order (POST /api/orders). */
export async function createOrder(payload: CreateOrderRequest): Promise<Order> {
  return apiSend<Order>("/api/orders", "POST", payload);
}

/** Submit a revision request message for an order. */
export async function requestRevision(id: string, message: string): Promise<Order> {
  const payload: RevisionRequest = { message };
  return apiSend<Order>(
    `/api/orders/${encodeURIComponent(id)}/revision`,
    "POST",
    payload
  );
}

/** All notifications for the signed-in user (newest first). */
export async function listNotifications(): Promise<Notification[]> {
  return apiGet<Notification[]>("/api/notifications");
}

/** Mark a single notification as read (PATCH /api/notifications/[id]). */
export async function markNotificationRead(id: string): Promise<Notification> {
  return apiSend<Notification>(
    `/api/notifications/${encodeURIComponent(id)}`,
    "PATCH"
  );
}
