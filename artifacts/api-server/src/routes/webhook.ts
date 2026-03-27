import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, users, conversations, messages, orders, products } from "@workspace/db";
import {
  type SalesContext,
  getNextStep,
  updateContextFromMessage,
  buildSmartPrompt,
  extractOrderFromText,
  isOrderComplete,
} from "../services/salesFlow";
import {
  callAI,
  detectIntent,
  getFallback,
  type ChatMessage,
} from "../services/ai";
import {
  emitNewOrder,
  emitNewMessage,
  emitConversationUpdated,
} from "../services/notifications";

const router: IRouter = Router();

router.post("/webhook/message", async (req, res) => {
  const { user_id, message_text, username } = req.body as {
    user_id: string;
    message_text: string;
    username?: string;
  };

  if (!user_id || !message_text) {
    res.status(400).json({ error: "user_id va message_text majburiy" });
    return;
  }

  try {
    // ── 1. Resolve user ────────────────────────────────────────────────
    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.instagramUserId, user_id))
      .limit(1);

    if (!user) {
      [user] = await db
        .insert(users)
        .values({ instagramUserId: user_id, username: username || null, language: "uz" })
        .returning();
    } else if (username && user.username !== username) {
      [user] = await db
        .update(users)
        .set({ username, updatedAt: new Date() })
        .where(eq(users.id, user.id))
        .returning();
    }

    // ── 2. Resolve conversation ────────────────────────────────────────
    let [conv] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.userId, user.id))
      .orderBy(desc(conversations.updatedAt))
      .limit(1);

    let ctx: SalesContext = { step: "greeting" };

    if (!conv) {
      [conv] = await db
        .insert(conversations)
        .values({
          userId: user.id,
          title: `Suhbat: ${username || user_id}`,
          state: "greeting",
          context: ctx,
        })
        .returning();
    } else {
      ctx = (conv.context as SalesContext) || { step: "greeting" };
      if (!ctx.step) ctx.step = "greeting";
    }

    // ── 3. Save user message ───────────────────────────────────────────
    await db.insert(messages).values({
      conversationId: conv.id,
      role: "user",
      content: message_text,
    });

    emitNewMessage({
      conversationId: conv.id,
      userId: user.id,
      username: user.username,
      role: "user",
      content: message_text,
    });

    // ── 4. Update context from message (regex-based extraction) ────────
    const updatedCtx = updateContextFromMessage(ctx, message_text);
    updatedCtx.step = getNextStep(updatedCtx.step, updatedCtx);

    // ── 5. Fetch recent history + products (parallel) ──────────────────
    const [existingMessages, availableProducts] = await Promise.all([
      db
        .select()
        .from(messages)
        .where(eq(messages.conversationId, conv.id))
        .orderBy(messages.createdAt)
        .limit(20),
      db.select().from(products).where(eq(products.inStock, true)).limit(10),
    ]);

    // ── 6. Intent detection (parallel with nothing — standalone) ────────
    const recentHistoryText = existingMessages
      .slice(-4)
      .map((m) => `${m.role === "user" ? "Mijoz" : "AI"}: ${m.content}`)
      .join("\n");

    const intent = await detectIntent(message_text, recentHistoryText);

    req.log.info(
      { intent, step: updatedCtx.step },
      "Intent detected"
    );

    // ── 7. Build smart system prompt ───────────────────────────────────
    const systemPrompt = buildSmartPrompt(updatedCtx, intent, availableProducts);

    const chatMessages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...existingMessages.slice(-12).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    // ── 8. Call AI for response ────────────────────────────────────────
    let aiReply: string;
    try {
      aiReply = await callAI(chatMessages, { maxTokens: 600, temperature: 0.78 });
    } catch {
      aiReply = getFallback("error", intent.language);
    }

    const cleanReply = aiReply
      .replace(/\[ORDER_READY\][\s\S]*?\[\/ORDER_READY\]/g, "")
      .trim();

    // ── 9. Save AI message ─────────────────────────────────────────────
    await db.insert(messages).values({
      conversationId: conv.id,
      role: "assistant",
      content: aiReply,
    });

    emitNewMessage({
      conversationId: conv.id,
      userId: user.id,
      username: user.username,
      role: "assistant",
      content: cleanReply,
    });

    // ── 10. Order detection and creation ──────────────────────────────
    let orderId: number | undefined;
    let orderDetected = false;

    const orderExtracted = extractOrderFromText(aiReply);
    const shouldCreateOrder =
      orderExtracted?.productInterest &&
      (isOrderComplete({ ...updatedCtx, ...orderExtracted }) ||
        updatedCtx.step === "order_placed");

    if (shouldCreateOrder && orderExtracted) {
      orderDetected = true;
      const merged: SalesContext = {
        ...updatedCtx,
        ...orderExtracted,
        step: "order_placed",
        customerType: intent.intent,
      };

      const [newOrder] = await db
        .insert(orders)
        .values({
          userId: user.id,
          conversationId: conv.id,
          productName: merged.productInterest || "Noma'lum mahsulot",
          size: merged.size || null,
          quantity: merged.quantity || 1,
          color: merged.color || null,
          phoneNumber: merged.phoneNumber || null,
          deliveryAddress: merged.deliveryAddress || null,
          status: "pending",
        })
        .returning();

      orderId = newOrder.id;

      await db.update(conversations).set({
        state: "order_placed",
        context: merged,
        updatedAt: new Date(),
      }).where(eq(conversations.id, conv.id));

      emitNewOrder({
        id: newOrder.id,
        productName: newOrder.productName,
        username: user.username,
        phoneNumber: newOrder.phoneNumber,
        size: newOrder.size,
        quantity: newOrder.quantity,
        conversationId: conv.id,
      });

      emitConversationUpdated({ conversationId: conv.id, state: "order_placed" });
    } else {
      const finalCtx: SalesContext = {
        ...updatedCtx,
        customerType: intent.intent,
      };

      await db.update(conversations).set({
        state: finalCtx.step,
        context: finalCtx,
        updatedAt: new Date(),
      }).where(eq(conversations.id, conv.id));

      emitConversationUpdated({ conversationId: conv.id, state: finalCtx.step });
    }

    res.json({
      reply: cleanReply,
      conversation_id: conv.id,
      current_step: updatedCtx.step,
      intent: intent.intent,
      language: intent.language,
      order_detected: orderDetected,
      ...(orderId ? { order_id: orderId } : {}),
    });
  } catch (err) {
    req.log.error({ err }, "Webhook xabarini qayta ishlashda xato");
    res.status(500).json({ error: "Ichki server xatosi" });
  }
});

export default router;
