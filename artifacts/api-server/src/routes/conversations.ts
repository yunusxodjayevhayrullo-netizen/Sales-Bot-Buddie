import { Router, type IRouter } from "express";
import { eq, desc, count, sql } from "drizzle-orm";
import { db, conversations, messages, users } from "@workspace/db";

const router: IRouter = Router();

router.get("/conversations", async (req, res) => {
  const { limit = "50", offset = "0" } = req.query as Record<string, string>;
  try {
    const rows = await db.select({
      id: conversations.id,
      userId: conversations.userId,
      title: conversations.title,
      state: conversations.state,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      instagramUserId: users.instagramUserId,
      username: users.username,
      messageCount: sql<number>`(SELECT COUNT(*) FROM messages WHERE messages.conversation_id = ${conversations.id})`,
    })
    .from(conversations)
    .leftJoin(users, eq(conversations.userId, users.id))
    .orderBy(desc(conversations.updatedAt))
    .limit(parseInt(limit))
    .offset(parseInt(offset));

    const [totalResult] = await db.select({ count: count() }).from(conversations);

    res.json({
      conversations: rows,
      total: totalResult.count,
    });
  } catch (err) {
    req.log.error({ err }, "Error listing conversations");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/conversations/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [conv] = await db.select().from(conversations).where(eq(conversations.id, id)).limit(1);
    if (!conv) {
      res.status(404).json({ error: "Conversation not found" });
      return;
    }

    const msgs = await db.select().from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);

    res.json({ ...conv, messages: msgs });
  } catch (err) {
    req.log.error({ err }, "Error fetching conversation");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
