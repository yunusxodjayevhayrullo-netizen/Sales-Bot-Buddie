import { useEffect, useRef, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";

let globalSocket: Socket | null = null;

function getSocket(): Socket {
  if (!globalSocket) {
    globalSocket = io({
      path: `${import.meta.env.BASE_URL}api/socket.io`.replace("//", "/"),
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });
  }
  return globalSocket;
}

export type NewOrderEvent = {
  id: number;
  productName: string;
  username?: string | null;
  phoneNumber?: string | null;
  size?: string | null;
  quantity: number;
  conversationId?: number | null;
  timestamp: string;
};

export type NewMessageEvent = {
  conversationId: number;
  userId: number;
  username?: string | null;
  role: string;
  content: string;
  timestamp: string;
};

export type ConversationUpdatedEvent = {
  conversationId: number;
  state: string;
  timestamp: string;
};

interface UseSocketOptions {
  onNewOrder?: (order: NewOrderEvent) => void;
  onNewMessage?: (msg: NewMessageEvent) => void;
  onConversationUpdated?: (evt: ConversationUpdatedEvent) => void;
}

export function useSocket(options: UseSocketOptions = {}) {
  const queryClient = useQueryClient();
  const { onNewOrder, onNewMessage, onConversationUpdated } = options;
  const onNewOrderRef = useRef(onNewOrder);
  const onNewMessageRef = useRef(onNewMessage);
  const onConversationUpdatedRef = useRef(onConversationUpdated);

  onNewOrderRef.current = onNewOrder;
  onNewMessageRef.current = onNewMessage;
  onConversationUpdatedRef.current = onConversationUpdated;

  useEffect(() => {
    const socket = getSocket();

    const handleNewOrder = (data: NewOrderEvent) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["listOrders"] });
      onNewOrderRef.current?.(data);
    };

    const handleNewMessage = (data: NewMessageEvent) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      queryClient.invalidateQueries({ queryKey: ["listConversations"] });
      onNewMessageRef.current?.(data);
    };

    const handleConversationUpdated = (data: ConversationUpdatedEvent) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      onConversationUpdatedRef.current?.(data);
    };

    socket.on("new_order", handleNewOrder);
    socket.on("new_message", handleNewMessage);
    socket.on("conversation_updated", handleConversationUpdated);

    return () => {
      socket.off("new_order", handleNewOrder);
      socket.off("new_message", handleNewMessage);
      socket.off("conversation_updated", handleConversationUpdated);
    };
  }, [queryClient]);

  const isConnected = useCallback(() => globalSocket?.connected ?? false, []);

  return { isConnected };
}
