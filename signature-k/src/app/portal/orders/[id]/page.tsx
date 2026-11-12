import { getOrder } from "@/lib/api/customer";
import type { Order } from "@/types/database";
import OrderDetailClient from "./order-detail-client";

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const { id } = await params;

  let order: Order | null = null;
  let error: string | null = null;

  try {
    order = await getOrder(id);
  } catch (err) {
    error = err instanceof Error ? err.message : "Could not load this order's details.";
  }

  return <OrderDetailClient order={order} error={error} />;
}
