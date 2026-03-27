import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, Instagram, Bot, Sparkles, RefreshCw, Info } from "lucide-react";
import { useReceiveWebhookMessage } from "@workspace/api-client-react";
import { cn } from "@/components/layout";

const SALES_STEPS = [
  { step: "greeting", label: "1. Salomlashish", desc: "AI mijozni kutib oladi" },
  { step: "need_identification", label: "2. Ehtiyoj aniqlash", desc: "Nima kerakligi so'raladi" },
  { step: "product_selection", label: "3. Mahsulot tanlash", desc: "AI assortiment taklif qiladi" },
  { step: "size_selection", label: "4. O'lcham tanlash", desc: "Mos o'lcham aniqlanadi" },
  { step: "delivery_details", label: "5. Yetkazib berish", desc: "Telefon va manzil so'raladi" },
  { step: "order_confirmation", label: "6. Tasdiqlash", desc: "Buyurtma tasdiqlanadi" },
];

const STEP_COLORS: Record<string, string> = {
  greeting: "text-blue-400 bg-blue-500/10 border-blue-500/20",
  need_identification: "text-purple-400 bg-purple-500/10 border-purple-500/20",
  product_selection: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  size_selection: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  delivery_details: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
  order_confirmation: "text-pink-400 bg-pink-500/10 border-pink-500/20",
  order_placed: "text-green-400 bg-green-500/10 border-green-500/20",
};

const STEP_LABELS: Record<string, string> = {
  greeting: "Salomlashish",
  need_identification: "Ehtiyoj aniqlash",
  product_selection: "Mahsulot tanlash",
  size_selection: "O'lcham tanlash",
  delivery_details: "Yetkazib berish",
  order_confirmation: "Tasdiqlash",
  order_placed: "Buyurtma qabul qilindi",
};

type Message = {
  role: "user" | "bot";
  content: string;
  step?: string;
  orderDetected?: boolean;
};

export default function WebhookTest() {
  const [userId, setUserId] = useState("test_user_" + Math.random().toString(36).slice(2, 7));
  const [username, setUsername] = useState("test_mijoz");
  const [messageText, setMessageText] = useState("");
  const [history, setHistory] = useState<Message[]>([]);
  const [currentStep, setCurrentStep] = useState<string>("greeting");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const webhookMutation = useReceiveWebhookMessage({
    mutation: {
      onSuccess: (data: any) => {
        setHistory((prev) => [
          ...prev,
          {
            role: "bot",
            content: data.reply,
            step: data.current_step,
            orderDetected: data.order_detected,
          },
        ]);
        if (data.current_step) setCurrentStep(data.current_step);
      },
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, webhookMutation.isPending]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    setHistory((prev) => [...prev, { role: "user", content: messageText }]);
    webhookMutation.mutate({
      data: { user_id: userId, username, message_text: messageText },
    });
    setMessageText("");
  };

  const resetChat = () => {
    setUserId("test_user_" + Math.random().toString(36).slice(2, 7));
    setHistory([]);
    setCurrentStep("greeting");
  };

  const currentStepIndex = SALES_STEPS.findIndex((s) => s.step === currentStep);

  return (
    <div className="max-w-5xl mx-auto space-y-6 h-[calc(100vh-6rem)] flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">
            AI Savdo Testi
          </h1>
          <p className="text-muted-foreground mt-1">
            Instagram xabarlarini simulatsiya qilib AI savdo assistentini sinab ko'ring.
          </p>
        </div>
        <button
          onClick={resetChat}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-sm text-muted-foreground hover:text-foreground transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Yangi suhbat
        </button>
      </div>

      <div className="glass-card rounded-2xl border border-white/5 p-4 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {SALES_STEPS.map((s, i) => (
            <div key={s.step} className="flex items-center gap-2">
              <div
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all",
                  i <= currentStepIndex
                    ? STEP_COLORS[s.step]
                    : "text-muted-foreground bg-white/5 border-white/5"
                )}
              >
                <span className={cn("w-1.5 h-1.5 rounded-full", i <= currentStepIndex ? "bg-current animate-pulse" : "bg-muted-foreground/30")} />
                {s.label}
              </div>
              {i < SALES_STEPS.length - 1 && (
                <div className={cn("w-6 h-px", i < currentStepIndex ? "bg-primary/50" : "bg-white/10")} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-6 flex-1 min-h-0">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-72 glass-card rounded-2xl border border-white/5 p-5 flex flex-col shrink-0"
        >
          <div className="flex items-center text-primary mb-5">
            <Instagram className="w-5 h-5 mr-2" />
            <h2 className="font-semibold">Instagram Profil</h2>
          </div>

          <div className="space-y-4 flex-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Foydalanuvchi ID
              </label>
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Username
              </label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-background/50 border border-white/10 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Joriy qadam
              </p>
              <div className={cn("px-3 py-2 rounded-lg text-xs font-medium border", STEP_COLORS[currentStep] || "bg-white/5 border-white/10 text-muted-foreground")}>
                {STEP_LABELS[currentStep] || currentStep}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 mt-5">
            <div className="flex items-start text-primary text-xs">
              <Info className="w-3.5 h-3.5 mr-2 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium mb-1">Sinash uchun yozing:</p>
                <ul className="space-y-1 text-muted-foreground">
                  <li>• "Salom, kiyim bor?"</li>
                  <li>• "Ko'ylak xohlayman"</li>
                  <li>• "M o'lcham bo'ladi"</li>
                  <li>• "+998901234567"</li>
                  <li>• "Toshkent, Chilonzor"</li>
                  <li>• "Ha, tasdiqlaman"</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 glass-card rounded-2xl border border-white/5 flex flex-col overflow-hidden relative"
        >
          <div className="p-4 border-b border-white/5 bg-white/[0.02] flex items-center shadow-sm">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary to-accent flex items-center justify-center mr-3 shadow-[0_0_15px_rgba(var(--primary),0.3)]">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">AI Savdo Assistenti</h3>
              <p className="text-xs text-green-400 font-medium flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 mr-1.5 animate-pulse" />
                Faol • O'zbek / Rus tilida
              </p>
            </div>
            {history.some((m) => m.orderDetected) && (
              <div className="ml-auto px-3 py-1 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-medium flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Buyurtma qabul qilindi!
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-background/30">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
                <Bot className="w-12 h-12 mb-4" />
                <p className="text-sm">Suhbatni boshlash uchun xabar yuboring</p>
                <p className="text-xs mt-1 opacity-70">masalan: "Salom!"</p>
              </div>
            ) : (
              history.map((msg, i) => (
                <div
                  key={i}
                  className={cn("flex max-w-[85%]", msg.role === "user" ? "ml-auto justify-end" : "mr-auto")}
                >
                  {msg.role === "bot" && (
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-3 mt-1 shrink-0 border border-primary/30">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div className="flex flex-col">
                    {msg.role === "bot" && msg.step && (
                      <span className={cn("text-[9px] font-medium px-1.5 py-0.5 rounded mb-1 self-start border", STEP_COLORS[msg.step] || "bg-white/10 text-muted-foreground border-white/10")}>
                        {STEP_LABELS[msg.step] || msg.step}
                      </span>
                    )}
                    <div
                      className={cn(
                        "px-5 py-3.5 rounded-2xl text-[15px] shadow-sm leading-relaxed whitespace-pre-wrap",
                        msg.role === "user"
                          ? "bg-white/10 text-foreground rounded-tr-sm border border-white/5"
                          : msg.orderDetected
                          ? "bg-green-600 text-white rounded-tl-sm shadow-[0_4px_15px_rgba(34,197,94,0.3)]"
                          : "bg-primary text-primary-foreground rounded-tl-sm shadow-[0_4px_15px_rgba(var(--primary),0.2)]"
                      )}
                    >
                      {msg.content}
                    </div>
                    {msg.orderDetected && (
                      <span className="text-[10px] text-green-400 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Buyurtma muvaffaqiyatli yaratildi
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
            {webhookMutation.isPending && (
              <div className="flex max-w-[85%] mr-auto">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-3 mt-1 shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
                <div className="px-5 py-3.5 rounded-2xl bg-card border border-white/10 rounded-tl-sm flex space-x-1.5 items-center h-12">
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                  <div className="w-2 h-2 rounded-full bg-primary animate-bounce" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-card/80 border-t border-white/5 backdrop-blur-md">
            <form onSubmit={handleSend} className="relative">
              <input
                type="text"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Xabar yozing... (masalan: Salom! Kiyim bor?)"
                disabled={webhookMutation.isPending}
                className="w-full pl-5 pr-14 py-3.5 bg-background/80 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 disabled:opacity-50 text-[15px]"
              />
              <button
                type="submit"
                disabled={!messageText.trim() || webhookMutation.isPending}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-primary hover:bg-primary/90 text-white disabled:opacity-50 disabled:hover:bg-primary transition-colors shadow-lg"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
