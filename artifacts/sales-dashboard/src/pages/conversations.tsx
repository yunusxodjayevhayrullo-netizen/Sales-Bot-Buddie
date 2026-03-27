import { useState } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Search, User as UserIcon, MessageSquare, Bot, Clock, Zap } from "lucide-react";
import { useConversationsList, useConversationDetails } from "@/hooks/use-conversations";
import { useSocket } from "@/hooks/use-socket";
import { cn } from "@/components/layout";

const STEP_LABELS: Record<string, string> = {
  greeting: "Salomlashish",
  need_identification: "Ehtiyoj aniqlash",
  product_selection: "Mahsulot tanlash",
  size_selection: "O'lcham tanlash",
  delivery_details: "Yetkazib berish",
  order_confirmation: "Tasdiqlash",
  order_placed: "Buyurtma qabul qilindi",
};

const STEP_COLORS: Record<string, string> = {
  greeting: "bg-blue-500/20 text-blue-400",
  need_identification: "bg-purple-500/20 text-purple-400",
  product_selection: "bg-orange-500/20 text-orange-400",
  size_selection: "bg-yellow-500/20 text-yellow-400",
  delivery_details: "bg-cyan-500/20 text-cyan-400",
  order_confirmation: "bg-pink-500/20 text-pink-400",
  order_placed: "bg-green-500/20 text-green-400",
};

export default function Conversations() {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: listData, isLoading: isListLoading, refetch } = useConversationsList();
  const { data: detailData, isLoading: isDetailLoading, refetch: refetchDetail } = useConversationDetails(selectedId);

  useSocket({
    onNewMessage: (msg) => {
      refetch();
      if (selectedId === msg.conversationId) {
        refetchDetail();
      }
    },
    onConversationUpdated: () => {
      refetch();
    },
  });

  const filteredConversations = listData?.conversations?.filter(
    (c) =>
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.username?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-4rem)] max-w-[1600px] mx-auto flex flex-col space-y-4">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Suhbatlar</h1>
        <p className="text-muted-foreground mt-1">
          AI savdo assistenti bilan mijozlar suhbatlarini kuzating.
        </p>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-1/3 min-w-[320px] max-w-[400px] glass-card rounded-2xl border border-white/5 flex flex-col overflow-hidden"
        >
          <div className="p-4 border-b border-white/5 bg-white/[0.02]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Suhbatlarni qidirish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-background/50 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {isListLoading ? (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Yuklanmoqda...
              </p>
            ) : filteredConversations?.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Suhbatlar topilmadi
              </p>
            ) : (
              filteredConversations?.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={cn(
                    "w-full text-left p-4 rounded-xl transition-all duration-200 border border-transparent",
                    selectedId === conv.id
                      ? "bg-primary/10 border-primary/20 shadow-[0_4px_20px_rgba(var(--primary),0.1)]"
                      : "hover:bg-white/5"
                  )}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h4
                      className={cn(
                        "font-medium text-sm truncate pr-2",
                        selectedId === conv.id ? "text-primary" : "text-foreground"
                      )}
                    >
                      {conv.username || conv.title}
                    </h4>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap pt-0.5">
                      {format(new Date(conv.updatedAt), "dd.MM HH:mm")}
                    </span>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground">
                    <MessageSquare className="w-3 h-3 mr-1.5" />
                    {conv.messageCount} xabar
                    <span className="mx-2">•</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-medium",
                        STEP_COLORS[conv.state] || "bg-white/10 text-muted-foreground"
                      )}
                    >
                      {STEP_LABELS[conv.state] || conv.state}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex-1 glass-card rounded-2xl border border-white/5 flex flex-col overflow-hidden relative"
        >
          {selectedId ? (
            isDetailLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : detailData ? (
              <>
                <div className="h-16 px-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02] shrink-0">
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-700 to-gray-900 flex items-center justify-center border border-white/10 mr-4 shadow-lg">
                      <UserIcon className="w-5 h-5 text-gray-300" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-foreground">{detailData.title}</h2>
                      <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                        <Clock className="w-3 h-3 mr-1" />
                        Boshlangan:{" "}
                        {format(new Date(detailData.createdAt), "dd.MM.yyyy")}
                      </div>
                    </div>
                  </div>

                  {detailData.context && Object.keys(detailData.context).length > 0 && (
                    <div className="hidden lg:flex items-center space-x-2 text-xs">
                      {(detailData.context as any).step && (
                        <span
                          className={cn(
                            "px-2 py-1 rounded-md text-[11px] font-medium",
                            STEP_COLORS[(detailData.context as any).step] ||
                              "bg-white/10 text-muted-foreground"
                          )}
                        >
                          <Zap className="w-3 h-3 inline mr-1" />
                          {STEP_LABELS[(detailData.context as any).step] ||
                            (detailData.context as any).step}
                        </span>
                      )}
                      {(detailData.context as any).productInterest && (
                        <span className="bg-primary/10 text-primary px-2 py-1 rounded-md border border-primary/20">
                          {(detailData.context as any).productInterest}
                        </span>
                      )}
                      {(detailData.context as any).size && (
                        <span className="bg-white/5 text-muted-foreground px-2 py-1 rounded-md border border-white/10">
                          O'lcham: {(detailData.context as any).size}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-background/30">
                  <AnimatePresence initial={false}>
                    {detailData.messages?.map((msg, idx) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: idx * 0.04 }}
                        className={cn(
                          "flex max-w-[80%]",
                          msg.role === "user" ? "ml-auto justify-end" : "mr-auto"
                        )}
                      >
                        {msg.role === "assistant" && (
                          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center mr-3 mt-1 shrink-0 border border-primary/30">
                            <Bot className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <div
                          className={cn(
                            "px-5 py-3.5 rounded-2xl text-[15px] shadow-sm leading-relaxed whitespace-pre-wrap",
                            msg.role === "user"
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-card border border-white/10 text-foreground rounded-tl-sm"
                          )}
                        >
                          {msg.content}
                          <div
                            className={cn(
                              "text-[10px] mt-2 text-right opacity-60",
                              msg.role === "user"
                                ? "text-primary-foreground"
                                : "text-muted-foreground"
                            )}
                          >
                            {format(new Date(msg.createdAt), "HH:mm")}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </>
            ) : null
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
              <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                <MessageSquare className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-display font-medium text-foreground mb-2">
                Suhbatni tanlang
              </h3>
              <p className="max-w-xs text-sm">
                Chap paneldan suhbatni tanlang va to'liq tarixni ko'ring.
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
