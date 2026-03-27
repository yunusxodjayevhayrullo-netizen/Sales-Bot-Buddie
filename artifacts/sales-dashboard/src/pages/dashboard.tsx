import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  ShoppingBag,
  MessageCircle,
  Users,
  TrendingUp,
  ArrowRight,
  Package,
  Bell,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useOrdersDashboard } from "@/hooks/use-orders";
import { useConversationsList } from "@/hooks/use-conversations";
import { useListUsers } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/status-badge";
import { useSocket, type NewOrderEvent } from "@/hooks/use-socket";

const STEP_LABELS: Record<string, string> = {
  greeting: "Salomlashish",
  need_identification: "Ehtiyoj aniqlash",
  product_selection: "Mahsulot tanlash",
  size_selection: "O'lcham tanlash",
  delivery_details: "Yetkazib berish",
  order_confirmation: "Tasdiqlash",
  order_placed: "Buyurtma qabul qilindi",
};

function StatCard({
  title,
  value,
  icon: Icon,
  delay,
  subtitle,
  accent,
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  delay: number;
  subtitle?: string;
  accent?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="glass-card p-6 rounded-2xl relative overflow-hidden group"
    >
      <div
        className={`absolute -right-6 -top-6 w-24 h-24 ${accent ? "bg-accent/10" : "bg-primary/10"} rounded-full blur-2xl group-hover:opacity-150 transition-all duration-500`}
      />
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <h3 className="text-3xl font-display font-bold text-foreground">{value}</h3>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-2">{subtitle}</p>
          )}
        </div>
        <div
          className={`w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-all duration-300 ${accent ? "group-hover:border-accent/30" : "group-hover:border-primary/30"}`}
        >
          <Icon className={`w-6 h-6 ${accent ? "text-accent" : "text-primary"}`} />
        </div>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { data: ordersData, isLoading: ordersLoading } = useOrdersDashboard();
  const { data: convData, isLoading: convLoading } = useConversationsList(1);
  const { data: usersData, isLoading: usersLoading } = useListUsers();
  const [recentOrders, setRecentOrders] = useState<NewOrderEvent[]>([]);

  useSocket({
    onNewOrder: (order) => {
      setRecentOrders((prev) => [order, ...prev].slice(0, 3));
    },
  });

  const totalRevenue =
    ordersData?.orders?.reduce((sum, order) => sum + (order.totalPrice || 0), 0) || 0;
  const pendingOrders =
    ordersData?.orders?.filter((o) => o.status === "pending").length || 0;

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("uz-UZ", {
      style: "currency",
      currency: "UZS",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            Bosh sahifa
          </h1>
          <p className="text-muted-foreground mt-1">
            Bugungi do'kon faoliyatini kuzating.
          </p>
        </div>
        {recentOrders.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm"
          >
            <Bell className="w-4 h-4 animate-pulse" />
            {recentOrders.length} yangi buyurtma
          </motion.div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Jami daromad"
          value={ordersLoading ? "..." : formatCurrency(totalRevenue)}
          icon={TrendingUp}
          delay={0.1}
        />
        <StatCard
          title="Jami buyurtmalar"
          value={ordersLoading ? "..." : ordersData?.total || 0}
          subtitle={`${pendingOrders} ta kutilmoqda`}
          icon={ShoppingBag}
          delay={0.2}
        />
        <StatCard
          title="Faol suhbatlar"
          value={convLoading ? "..." : convData?.total || 0}
          icon={MessageCircle}
          delay={0.3}
          accent
        />
        <StatCard
          title="Jami mijozlar"
          value={usersLoading ? "..." : usersData?.length || 0}
          icon={Users}
          delay={0.4}
          accent
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="lg:col-span-2 glass-card rounded-2xl border border-white/5 overflow-hidden flex flex-col"
        >
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-xl font-display font-bold">So'nggi buyurtmalar</h2>
            <Link
              href="/orders"
              className="text-sm text-primary hover:text-primary-foreground transition-colors flex items-center"
            >
              Hammasini ko'rish <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 border-b border-white/5">
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Mahsulot
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Mijoz
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Holat
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Sana
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {ordersLoading ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      Yuklanmoqda...
                    </td>
                  </tr>
                ) : ordersData?.orders?.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-muted-foreground">
                      Hali buyurtmalar yo'q
                    </td>
                  </tr>
                ) : (
                  ordersData?.orders?.slice(0, 5).map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-6 py-4 text-sm font-medium">#{order.id}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center mr-3">
                            <Package className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{order.productName}</p>
                            <p className="text-xs text-muted-foreground">
                              {order.quantity} dona
                              {order.size ? ` • O'lcham: ${order.size}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {(order as any).username || order.phoneNumber || "Noma'lum"}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {format(new Date(order.createdAt), "dd.MM.yyyy")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="glass-card rounded-2xl border border-white/5 p-6 flex flex-col relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
          <h2 className="text-xl font-display font-bold mb-6">Tezkor harakatlar</h2>

          <div className="space-y-4 flex-1">
            <Link href="/products" className="block">
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-primary/30 transition-all duration-300 flex items-center group cursor-pointer">
                <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <Package className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-medium group-hover:text-primary transition-colors">
                    Mahsulotlar
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Assortimentni boshqarish
                  </p>
                </div>
              </div>
            </Link>

            <Link href="/webhook-test" className="block">
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-accent/30 transition-all duration-300 flex items-center group cursor-pointer">
                <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <Zap className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h4 className="font-medium group-hover:text-accent transition-colors">
                    AI Testlash
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Instagram DM simulatsiyasi
                  </p>
                </div>
              </div>
            </Link>

            <Link href="/conversations" className="block">
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-green-500/30 transition-all duration-300 flex items-center group cursor-pointer">
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <h4 className="font-medium group-hover:text-green-400 transition-colors">
                    Suhbatlar
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Mijozlar bilan muloqot
                  </p>
                </div>
              </div>
            </Link>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/20">
            <div className="flex items-center text-xs text-primary font-medium mb-1">
              <Zap className="w-3.5 h-3.5 mr-1.5" />
              6 Qadam Savdo Tizimi
            </div>
            <p className="text-xs text-muted-foreground">
              Salomlashish → Ehtiyoj → Mahsulot → O'lcham → Yetkazib berish → Tasdiqlash
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
