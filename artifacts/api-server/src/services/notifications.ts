import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";
import { logger } from "../lib/logger";

let io: SocketIOServer | null = null;

export function initSocketIO(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    path: "/api/socket.io",
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Admin dashboard connected via Socket.io");

    socket.on("disconnect", () => {
      logger.info({ socketId: socket.id }, "Admin dashboard disconnected");
    });
  });

  logger.info("Socket.io initialized");
  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitNewOrder(orderData: {
  id: number;
  productName: string;
  username?: string | null;
  phoneNumber?: string | null;
  size?: string | null;
  quantity: number;
  conversationId?: number | null;
}): void {
  if (!io) return;
  io.emit("new_order", {
    ...orderData,
    timestamp: new Date().toISOString(),
  });
  logger.info({ orderId: orderData.id }, "Emitted new_order event via Socket.io");
}

export function emitNewMessage(data: {
  conversationId: number;
  userId: number;
  username?: string | null;
  role: string;
  content: string;
}): void {
  if (!io) return;
  io.emit("new_message", {
    ...data,
    timestamp: new Date().toISOString(),
  });
}

export function emitConversationUpdated(data: {
  conversationId: number;
  state: string;
}): void {
  if (!io) return;
  io.emit("conversation_updated", {
    ...data,
    timestamp: new Date().toISOString(),
  });
}
