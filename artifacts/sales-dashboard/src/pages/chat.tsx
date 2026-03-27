import { useState, useEffect, useRef } from "react";
import { Send, ShoppingBag, ChevronLeft, RefreshCw, AlertCircle } from "lucide-react";
import { useReceiveWebhookMessage } from "@workspace/api-client-react";

type Message = {
  id: string;
  role: "user" | "assistant" | "error";
  content: string;
  ts: number;
  canRetry?: boolean;
};

function getOrCreateUserId(): string {
  try {
    const key = "insta_chat_user_id";
    let id = localStorage.getItem(key);
    if (!id) {
      id = "customer_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "customer_" + Math.random().toString(36).slice(2, 10);
  }
}

function getOrCreateMessages(): Message[] {
  try {
    const raw = sessionStorage.getItem("insta_chat_messages");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveMessages(msgs: Message[]) {
  try {
    sessionStorage.setItem("insta_chat_messages", JSON.stringify(msgs.slice(-80)));
  } catch {}
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" });
}

const INTRO: Message = {
  id: "intro",
  role: "assistant",
  content: "Assalomu alaykum! 👋 Xush kelibsiz! Men sizga kiyim tanlashda yordam beraman. Nima kerak?",
  ts: Date.now(),
};

export default function Chat() {
  const userId = useRef(getOrCreateUserId());
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = getOrCreateMessages();
    return saved.length > 0 ? saved : [INTRO];
  });
  const [text, setText] = useState("");
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const mutation = useReceiveWebhookMessage({
    mutation: {
      onSuccess: (data: any) => {
        const reply: Message = {
          id: Date.now() + "_ai",
          role: "assistant",
          content: data.reply,
          ts: Date.now(),
        };
        setMessages((prev) => {
          const next = [...prev, reply];
          saveMessages(next);
          return next;
        });
        setLastFailedText(null);
      },
      onError: () => {
        const errMsg: Message = {
          id: Date.now() + "_err",
          role: "error",
          content: "Kechirasiz, xabar yuborishda muammo yuz berdi. Qayta urinib ko'ring.",
          ts: Date.now(),
          canRetry: true,
        };
        setMessages((prev) => {
          const next = [...prev, errMsg];
          saveMessages(next);
          return next;
        });
      },
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, mutation.isPending]);

  const send = (e?: React.FormEvent, retryText?: string) => {
    e?.preventDefault();
    const trimmed = (retryText ?? text).trim();
    if (!trimmed || mutation.isPending) return;

    if (!retryText) {
      const userMsg: Message = {
        id: Date.now() + "_u",
        role: "user",
        content: trimmed,
        ts: Date.now(),
      };
      setMessages((prev) => {
        const next = [...prev, userMsg];
        saveMessages(next);
        return next;
      });
      setText("");
    } else {
      setMessages((prev) => {
        const next = prev.filter((m) => !m.canRetry);
        saveMessages(next);
        return next;
      });
    }

    setLastFailedText(trimmed);

    mutation.mutate({
      data: {
        user_id: userId.current,
        username: "customer",
        message_text: trimmed,
      },
    });

    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const clearChat = () => {
    const fresh: Message[] = [INTRO];
    setMessages(fresh);
    saveMessages(fresh);
    try {
      const newId = "customer_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("insta_chat_user_id", newId);
      userId.current = newId;
    } catch {}
    setLastFailedText(null);
  };

  return (
    <div className="flex flex-col h-screen max-w-lg mx-auto bg-[#0a0a0f] relative">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#111118] border-b border-white/8 shrink-0 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#833ab4] via-[#fd1d1d] to-[#fcb045] flex items-center justify-center shadow-lg shrink-0">
          <ShoppingBag className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-[15px] font-semibold text-white leading-tight">InstaSales Do'kon</h1>
          <p className="text-[12px] text-green-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block animate-pulse" />
            Onlayn • O'zbek / Rus tilida
          </p>
        </div>
        <button
          onClick={clearChat}
          title="Yangi suhbat"
          className="p-2 rounded-full hover:bg-white/8 transition-colors text-muted-foreground hover:text-white"
        >
          <ChevronLeft className="w-5 h-5 rotate-180" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.map((msg) => {
          if (msg.role === "error") {
            return (
              <div key={msg.id} className="flex items-end gap-2 justify-start">
                <div className="w-7 h-7 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center shrink-0 mb-0.5">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                </div>
                <div className="flex flex-col gap-1 max-w-[80%] items-start">
                  <div className="px-4 py-2.5 rounded-2xl rounded-bl-md bg-red-500/10 border border-red-500/20 text-red-300 text-[13.5px] leading-relaxed">
                    {msg.content}
                  </div>
                  {msg.canRetry && lastFailedText && (
                    <button
                      onClick={() => send(undefined, lastFailedText)}
                      disabled={mutation.isPending}
                      className="flex items-center gap-1.5 text-[12px] text-red-400 hover:text-red-300 disabled:opacity-50 transition-colors px-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Qayta urinish
                    </button>
                  )}
                  <span className="text-[11px] text-gray-600 px-1">{formatTime(msg.ts)}</span>
                </div>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#833ab4] via-[#fd1d1d] to-[#fcb045] flex items-center justify-center shrink-0 mb-0.5 shadow">
                  <ShoppingBag className="w-3.5 h-3.5 text-white" />
                </div>
              )}

              <div className={`flex flex-col gap-0.5 max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`
                    px-4 py-2.5 rounded-2xl text-[14.5px] leading-relaxed whitespace-pre-wrap break-words shadow-sm
                    ${msg.role === "user"
                      ? "bg-[#3797f0] text-white rounded-br-md"
                      : "bg-[#1e1e2a] text-gray-100 rounded-bl-md border border-white/6"
                    }
                  `}
                >
                  {msg.content}
                </div>
                <span className="text-[11px] text-gray-600 px-1">{formatTime(msg.ts)}</span>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {mutation.isPending && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#833ab4] via-[#fd1d1d] to-[#fcb045] flex items-center justify-center shrink-0 mb-0.5 shadow">
              <ShoppingBag className="w-3.5 h-3.5 text-white" />
            </div>
            <div className="flex flex-col gap-1 items-start">
              <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-[#1e1e2a] border border-white/6 flex gap-1.5 items-center">
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:0ms]" />
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-gray-400 animate-bounce [animation-delay:300ms]" />
              </div>
              <span className="text-[11px] text-gray-600 px-1">AI javob yozmoqda...</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3 bg-[#111118] border-t border-white/8 shrink-0">
        <form onSubmit={send} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Xabar yozing..."
            disabled={mutation.isPending}
            autoComplete="off"
            className="flex-1 px-4 py-2.5 rounded-full bg-[#1e1e2a] border border-white/8 text-[14.5px] text-white placeholder:text-gray-500 focus:outline-none focus:border-[#3797f0]/60 focus:ring-1 focus:ring-[#3797f0]/30 disabled:opacity-50 transition-all"
          />
          <button
            type="submit"
            disabled={!text.trim() || mutation.isPending}
            className="w-10 h-10 rounded-full bg-[#3797f0] hover:bg-[#2d86df] disabled:opacity-40 disabled:hover:bg-[#3797f0] flex items-center justify-center transition-colors shadow-lg shrink-0"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </form>
      </div>
    </div>
  );
}
