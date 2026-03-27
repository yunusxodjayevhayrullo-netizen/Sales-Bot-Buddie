import { useState } from "react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Search, ChevronDown, Check, Bell } from "lucide-react";
import { useOrdersTable, useUpdateOrder } from "@/hooks/use-orders";
import { StatusBadge } from "@/components/status-badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandItem } from "@/components/ui/command";
import { useSocket } from "@/hooks/use-socket";

const STATUSES = [
  { value: "pending", label: "Kutilmoqda" },
  { value: "confirmed", label: "Tasdiqlangan" },
  { value: "shipped", label: "Jo'natildi" },
  { value: "delivered", label: "Yetkazildi" },
  { value: "cancelled", label: "Bekor qilindi" },
];

export default function Orders() {
  const [searchTerm, setSearchTerm] = useState("");
  const [hasNewOrders, setHasNewOrders] = useState(false);
  const { data, isLoading, refetch } = useOrdersTable();
  const updateOrder = useUpdateOrder();

  useSocket({
    onNewOrder: () => {
      setHasNewOrders(true);
      refetch();
    },
  });

  const handleStatusChange = (orderId: number, newStatus: string) => {
    updateOrder.mutate({ id: orderId, data: { status: newStatus } });
  };

  const filteredOrders = data?.orders?.filter(
    (order) =>
      order.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order as any).username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.toString().includes(searchTerm)
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto h-full flex flex-col">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Buyurtmalar
          </h1>
          <p className="text-muted-foreground mt-1">
            Mijozlar buyurtmalarini kuzatib boring.
          </p>
        </div>
        {hasNewOrders && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-medium"
          >
            <Bell className="w-3.5 h-3.5 animate-pulse" />
            Yangi buyurtma keldi!
          </motion.div>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl border border-white/5 flex-1 flex flex-col overflow-hidden"
      >
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="ID, mahsulot yoki mijoz bo'yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-background/50 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all placeholder:text-muted-foreground/50"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-card z-10 shadow-md">
              <tr className="border-b border-white/5">
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Mijoz
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Mahsulot
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Tafsilotlar
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Sana
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Holat
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : filteredOrders?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Buyurtmalar topilmadi.
                  </td>
                </tr>
              ) : (
                filteredOrders?.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-white/[0.02] transition-colors group"
                  >
                    <td className="px-6 py-4 font-medium">#{order.id}</td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-foreground">
                        {(order as any).username || "Noma'lum"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {order.phoneNumber || "Telefon yo'q"}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium">{order.productName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {order.totalPrice
                          ? new Intl.NumberFormat("uz-UZ", {
                              style: "currency",
                              currency: "UZS",
                              maximumFractionDigits: 0,
                            }).format(order.totalPrice)
                          : "Narx ko'rsatilmagan"}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs text-muted-foreground">
                        Miqdor:{" "}
                        <span className="text-foreground">{order.quantity}</span>
                      </p>
                      {order.size && (
                        <p className="text-xs text-muted-foreground">
                          O'lcham:{" "}
                          <span className="text-foreground">{order.size}</span>
                        </p>
                      )}
                      {order.deliveryAddress && (
                        <p
                          className="text-xs text-muted-foreground mt-1 max-w-[150px] truncate"
                          title={order.deliveryAddress}
                        >
                          {order.deliveryAddress}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {format(new Date(order.createdAt), "dd.MM.yyyy HH:mm")}
                    </td>
                    <td className="px-6 py-4">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-auto p-0 hover:bg-transparent flex items-center"
                          >
                            <StatusBadge status={order.status} />
                            <ChevronDown className="w-4 h-4 ml-2 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          className="w-48 p-1 bg-card border-white/10 shadow-xl"
                          align="start"
                        >
                          <Command>
                            <CommandGroup>
                              {STATUSES.map((s) => (
                                <CommandItem
                                  key={s.value}
                                  onSelect={() =>
                                    handleStatusChange(order.id, s.value)
                                  }
                                  className="cursor-pointer flex items-center justify-between text-sm py-2 px-3 rounded-md hover:bg-white/10 aria-selected:bg-white/10"
                                >
                                  {s.label}
                                  {order.status === s.value && (
                                    <Check className="w-4 h-4 text-primary" />
                                  )}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
