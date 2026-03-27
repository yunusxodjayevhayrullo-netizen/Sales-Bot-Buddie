import { cn } from "@/components/layout";

const STATUS_LABELS: Record<string, string> = {
  pending: "Kutilmoqda",
  confirmed: "Tasdiqlangan",
  shipped: "Jo'natildi",
  delivered: "Yetkazildi",
  cancelled: "Bekor qilindi",
};

export function StatusBadge({ status }: { status: string }) {
  const normalizedStatus = status?.toLowerCase() || "pending";

  const styles =
    {
      pending:
        "bg-yellow-500/10 text-yellow-500 border-yellow-500/20 shadow-[0_0_10px_rgba(234,179,8,0.1)]",
      confirmed:
        "bg-blue-500/10 text-blue-500 border-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.1)]",
      shipped:
        "bg-green-500/10 text-green-500 border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.1)]",
      delivered:
        "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]",
      cancelled:
        "bg-red-500/10 text-red-500 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]",
    }[normalizedStatus] || "bg-gray-500/10 text-gray-400 border-gray-500/20";

  const label = STATUS_LABELS[normalizedStatus] || status;

  return (
    <span
      className={cn(
        "px-3 py-1 text-xs font-medium rounded-full border inline-flex items-center",
        styles
      )}
    >
      <span
        className="w-1.5 h-1.5 rounded-full mr-2"
        style={{ backgroundColor: "currentColor" }}
      />
      {label}
    </span>
  );
}
