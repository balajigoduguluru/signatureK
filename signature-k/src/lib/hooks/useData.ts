"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOrders, updateOrder, type AdminOrder, type UpdateOrderInput, type OrderStatus } from "@/lib/api/admin-ops";
import { getPortfolioItems } from "@/lib/api/portfolio";

// --- PORTFOLIO HOOK ---
export function usePortfolio() {
  return useQuery({
    queryKey: ["portfolio"],
    queryFn: () => getPortfolioItems(),
  });
}

// --- ADMIN ORDERS HOOK & MUTATION WITH OPTIMISTIC UPDATES ---
export function useAdminOrders(status?: OrderStatus) {
  return useQuery({
    queryKey: ["admin-orders", status],
    queryFn: () => getOrders(status ? { status } : undefined),
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOrderInput }) => updateOrder(id, input),
    onMutate: async ({ id, input }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-orders"] });
      await queryClient.cancelQueries({ queryKey: ["admin-order", id] });

      const previousOrders = queryClient.getQueryData<AdminOrder[]>(["admin-orders"]);

      // Optimistically update the list
      if (previousOrders && input.status) {
        queryClient.setQueryData<AdminOrder[]>(
          ["admin-orders"],
          previousOrders.map((order) =>
            order.id === id ? { ...order, status: input.status as OrderStatus } : order
          )
        );
      }

      return { previousOrders };
    },
    onError: (_err, _variables, context) => {
      if (context?.previousOrders) {
        queryClient.setQueryData(["admin-orders"], context.previousOrders);
      }
    },
    onSettled: (_data, _error, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-order", id] });
    },
  });
}
