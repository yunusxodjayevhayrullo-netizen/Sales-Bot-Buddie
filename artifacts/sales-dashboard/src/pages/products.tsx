import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Edit2, Trash2, PackageSearch } from "lucide-react";
import { motion } from "framer-motion";
import { useProductsList, useAddProduct, useEditProduct, useRemoveProduct } from "@/hooks/use-products";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const productSchema = z.object({
  name: z.string().min(1, "Mahsulot nomi majburiy"),
  description: z.string().optional(),
  price: z.coerce.number().min(0, "Narx musbat bo'lishi kerak"),
  sizes: z.string().optional(),
  colors: z.string().optional(),
  category: z.string().optional(),
  inStock: z.boolean().default(true),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function Products() {
  const { data: products, isLoading } = useProductsList();
  const addMutation = useAddProduct();
  const editMutation = useEditProduct();
  const removeMutation = useRemoveProduct();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: { inStock: true, sizes: "XS,S,M,L,XL,XXL" },
  });

  const openAddDialog = () => {
    setEditingId(null);
    form.reset({
      name: "",
      description: "",
      price: 0,
      sizes: "XS,S,M,L,XL,XXL",
      colors: "",
      category: "",
      inStock: true,
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (product: any) => {
    setEditingId(product.id);
    form.reset({
      name: product.name,
      description: product.description || "",
      price: product.price,
      sizes: product.sizes || "",
      colors: product.colors || "",
      category: product.category || "",
      inStock: product.inStock,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: ProductFormData) => {
    if (editingId) {
      editMutation.mutate(
        { id: editingId, data },
        { onSuccess: () => setIsDialogOpen(false) }
      );
    } else {
      addMutation.mutate(
        { data },
        { onSuccess: () => setIsDialogOpen(false) }
      );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Mahsulotlar</h1>
          <p className="text-muted-foreground mt-1">
            Do'kon assortimentini boshqaring.
          </p>
        </div>
        <Button
          onClick={openAddDialog}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_15px_rgba(var(--primary),0.4)] transition-all"
        >
          <Plus className="w-4 h-4 mr-2" /> Mahsulot qo'shish
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl border border-white/5 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white/[0.02]">
              <tr className="border-b border-white/5">
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Mahsulot
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Narx
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  O'lcham va ranglar
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Holat
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">
                  Amallar
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : products?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <PackageSearch className="w-12 h-12 mb-4 opacity-50" />
                      <p>Mahsulotlar topilmadi. Birinchi mahsulotni qo'shing!</p>
                    </div>
                  </td>
                </tr>
              ) : (
                products?.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-6 py-4">
                      <p className="font-medium text-foreground">{product.name}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-xs">
                        {product.description || "Tavsif yo'q"}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {new Intl.NumberFormat("uz-UZ", {
                        style: "currency",
                        currency: "UZS",
                        maximumFractionDigits: 0,
                      }).format(product.price)}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs text-muted-foreground">
                        <span className="text-foreground/80">O'lchamlar:</span>{" "}
                        {product.sizes || "-"}
                      </p>
                      {product.colors && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          <span className="text-foreground/80">Ranglar:</span>{" "}
                          {product.colors}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 text-[10px] font-medium rounded-full border ${
                          product.inStock
                            ? "bg-green-500/10 text-green-400 border-green-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                        }`}
                      >
                        {product.inStock ? "Mavjud" : "Tugagan"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(product)}
                          className="h-8 w-8 hover:text-primary"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            if (confirm("Bu mahsulotni o'chirishni tasdiqlaysizmi?")) {
                              removeMutation.mutate({ id: product.id });
                            }
                          }}
                          className="h-8 w-8 hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-card border border-white/10 sm:max-w-[500px] shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-display">
              {editingId ? "Mahsulotni tahrirlash" : "Yangi mahsulot qo'shish"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-4">
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Mahsulot nomi <span className="text-destructive">*</span>
                </label>
                <input
                  {...form.register("name")}
                  className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="masalan: Yozgi futbolka"
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Narx (so'm) <span className="text-destructive">*</span>
                </label>
                <input
                  type="number"
                  {...form.register("price")}
                  className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="150000"
                />
                {form.formState.errors.price && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Kategoriya
                </label>
                <input
                  {...form.register("category")}
                  className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="masalan: Futbolkalar, Ko'ylaklar"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Tavsif</label>
                <textarea
                  {...form.register("description")}
                  className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[80px]"
                  placeholder="Mahsulot haqida qisqa ma'lumot..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    O'lchamlar (vergul bilan)
                  </label>
                  <input
                    {...form.register("sizes")}
                    className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="S,M,L,XL"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">
                    Ranglar (vergul bilan)
                  </label>
                  <input
                    {...form.register("colors")}
                    className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Qizil, Ko'k, Qora"
                  />
                </div>
              </div>

              <label className="flex items-center space-x-3 cursor-pointer p-3 border border-white/5 rounded-lg bg-white/[0.02] mt-2">
                <input
                  type="checkbox"
                  {...form.register("inStock")}
                  className="w-5 h-5 rounded border-white/20 text-primary focus:ring-primary/50 bg-background accent-primary"
                />
                <span className="text-sm font-medium">
                  Mahsulot hozir mavjud (omborda bor)
                </span>
              </label>
            </div>

            <DialogFooter className="pt-4 border-t border-white/5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="border-white/10 hover:bg-white/5"
              >
                Bekor qilish
              </Button>
              <Button
                type="submit"
                disabled={addMutation.isPending || editMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {addMutation.isPending || editMutation.isPending
                  ? "Saqlanmoqda..."
                  : "Saqlash"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
