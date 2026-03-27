import { useQueryClient } from "@tanstack/react-query";
import { 
  useListOrders, 
  useUpdateOrderStatus, 
  getListOrdersQueryKey 
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useOrdersDashboard() {
  return useListOrders({ limit: 100 });
}

export function useOrdersTable(limit = 50, offset = 0) {
  return useListOrders({ limit, offset });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutation = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        // Invalidate all list orders queries
        queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
        toast({
          title: "Order Updated",
          description: "The order status has been successfully updated.",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to update order status.",
          variant: "destructive",
        });
      }
    }
  });

  return mutation;
}
