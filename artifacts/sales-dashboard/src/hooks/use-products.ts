import { useQueryClient } from "@tanstack/react-query";
import { 
  useListProducts, 
  useCreateProduct, 
  useUpdateProduct, 
  useDeleteProduct,
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useProductsList() {
  return useListProducts();
}

export function useAddProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useCreateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
        toast({ title: "Product Added", description: "Product has been created successfully." });
      },
      onError: (error) => {
        toast({ title: "Error", description: error.message || "Failed to create product.", variant: "destructive" });
      }
    }
  });
}

export function useEditProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useUpdateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
        toast({ title: "Product Updated", description: "Product has been updated successfully." });
      },
      onError: (error) => {
        toast({ title: "Error", description: error.message || "Failed to update product.", variant: "destructive" });
      }
    }
  });
}

export function useRemoveProduct() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useDeleteProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
        toast({ title: "Product Deleted", description: "Product has been removed." });
      },
      onError: (error) => {
        toast({ title: "Error", description: error.message || "Failed to delete product.", variant: "destructive" });
      }
    }
  });
}
