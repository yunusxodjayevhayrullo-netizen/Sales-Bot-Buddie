import { Router, type IRouter } from "express";
import { eq, desc, count, SQL } from "drizzle-orm";
import { db, orders, users } from "@workspace/db";

const router: IRouter = Router();

router.get("/orders", async (req, res) => {
  const { status, limit = "50", offset = "0" } = req.query as Record<string, string>;
  try {
    let query = db.select({
      id: orders.id,
      userId: orders.userId,
      conversationId: orders.conversationId,
      productName: orders.productName,
      size: orders.size,
      quantity: orders.quantity,
      color: orders.color,
      phoneNumber: orders.phoneNumber,
      deliveryAddress: orders.deliveryAddress,
      totalPrice: orders.totalPrice,
      status: orders.status,
      notes: orders.notes,
      createdAt: orders.createdAt,
      updatedAt: orders.updatedAt,
      instagramUserId: users.instagramUserId,
      username: users.username,
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(parseInt(limit))
    .offset(parseInt(offset));

    const [totalResult] = await db.select({ count: count() }).from(orders);
    const orderRows = await query;

    res.json({
      orders: orderRows,
      total: totalResult.count,
    });
  } catch (err) {
    req.log.error({ err }, "Error listing orders");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/orders", async (req, res) => {
  const { userId, productName, size, quantity, color, phoneNumber, deliveryAddress, totalPrice, notes } = req.body;

  if (!userId || !productName) {
    res.status(400).json({ error: "userId and productName are required" });
    return;
  }

  try {
    const [order] = await db.insert(orders).values({
      userId,
      productName,
      size,
      quantity: quantity || 1,
      color,
      phoneNumber,
      deliveryAddress,
      totalPrice,
      notes,
      status: "pending",
    }).returning();

    res.status(201).json(order);
  } catch (err) {
    req.log.error({ err }, "Error creating order");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/orders/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Error fetching order");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/orders/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { status } = req.body;

  if (!status) {
    res.status(400).json({ error: "status is required" });
    return;
  }

  try {
    const [order] = await db.update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();

    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }

    res.json(order);
  } catch (err) {
    req.log.error({ err }, "Error updating order");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
