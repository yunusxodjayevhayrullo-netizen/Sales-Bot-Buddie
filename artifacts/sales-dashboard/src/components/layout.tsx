import { Link, useLocation } from "wouter";
import { LayoutDashboard, ShoppingCart, MessageSquare, Package, Webhook, Bell } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useState, useEffect } from "react";
import { useSocket, type NewOrderEvent } from "@/hooks/use-socket";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const NAV_ITEMS = [
  { href: "/", label: "Bosh sahifa", icon: LayoutDashboard },
  { href: "/orders", label: "Buyurtmalar", icon: ShoppingCart },
  { href: "/conversations", label: "Suhbatlar", icon: MessageSquare },
  { href: "/products", label: "Mahsulotlar", icon: Package },
  { href: "/webhook-test", label: "Test Xabar", icon: Webhook },
];

function NotificationBanner({ notification, onClose }: { notification: NewOrderEvent; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 6000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm w-full">
      <div className="glass-card rounded-xl border border-green-500/30 bg-green-500/5 p-4 shadow-[0_0_30px_rgba(34,197,94,0.2)] flex items-start gap-3 animate-in slide-in-from-right-10 duration-300">
        <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center shrink-0">
          <ShoppingCart className="w-5 h-5 text-green-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-green-400">🎉 Yangi buyurtma!</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {notification.productName} — {notification.username || notification.phoneNumber || "Mijoz"}
          </p>
          {notification.size && (
            <p className="text-xs text-muted-foreground">O'lcham: {notification.size}</p>
          )}
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xs mt-0.5">✕</button>
      </div>
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [notifications, setNotifications] = useState<NewOrderEvent[]>([]);

  useSocket({
    onNewOrder: (order) => {
      setNotifications((prev) => [...prev, order]);
    },
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/30">
      {notifications.map((n) => (
        <NotificationBanner
          key={n.timestamp}
          notification={n}
          onClose={() =>
            setNotifications((prev) => prev.filter((x) => x.timestamp !== n.timestamp))
          }
        />
      ))}

      <aside className="w-64 flex-shrink-0 glass-panel border-r border-r-white/5 flex flex-col z-20 relative">
        <div className="h-20 flex items-center px-6 border-b border-white/5 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-50" />
          <img
            src={`${import.meta.env.BASE_URL}images/logo.png`}
            alt="Logo"
            className="w-8 h-8 rounded-lg shadow-[0_0_15px_rgba(var(--primary),0.5)] z-10"
          />
          <h1 className="ml-3 font-display font-bold text-xl tracking-tight text-white z-10">
            InstaSales
          </h1>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              location === item.href ||
              (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href} className="block">
                <div
                  className={cn(
                    "flex items-center px-3 py-3 rounded-xl transition-all duration-300 group cursor-pointer",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 mr-3 transition-transform duration-300",
                      isActive
                        ? "scale-110 drop-shadow-[0_0_8px_rgba(var(--primary),0.8)]"
                        : "group-hover:scale-110 group-hover:text-foreground"
                    )}
                  />
                  <span className="font-medium">{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),1)] animate-pulse" />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="px-4 py-3 rounded-xl bg-white/5 flex items-center">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-sm font-bold text-white shadow-lg">
              A
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-foreground">Admin</p>
              <p className="text-xs text-muted-foreground">Do'kon boshqaruvchisi</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 left-[20%] w-[400px] h-[400px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="flex-1 overflow-y-auto p-8 z-10 relative">{children}</div>
      </main>
    </div>
  );
}
