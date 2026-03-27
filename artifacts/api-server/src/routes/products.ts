import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, products } from "@workspace/db";

const router: IRouter = Router();

router.get("/products", async (req, res) => {
  try {
    const rows = await db.select().from(products).orderBy(products.createdAt);
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Error listing products");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/products", async (req, res) => {
  const { name, description, price, sizes, colors, inStock, category } = req.body;

  if (!name || price === undefined) {
    res.status(400).json({ error: "name and price are required" });
    return;
  }

  try {
    const [product] = await db.insert(products).values({
      name,
      description,
      price: parseFloat(price),
      sizes: sizes || "XS,S,M,L,XL,XXL",
      colors,
      inStock: inStock !== false,
      category,
    }).returning();

    res.status(201).json(product);
  } catch (err) {
    req.log.error({ err }, "Error creating product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, description, price, sizes, colors, inStock, category } = req.body;

  try {
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = parseFloat(price);
    if (sizes !== undefined) updates.sizes = sizes;
    if (colors !== undefined) updates.colors = colors;
    if (inStock !== undefined) updates.inStock = inStock;
    if (category !== undefined) updates.category = category;

    const [product] = await db.update(products).set(updates).where(eq(products.id, id)).returning();

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    res.json(product);
  } catch (err) {
    req.log.error({ err }, "Error updating product");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [deleted] = await db.delete(products).where(eq(products.id, id)).returning();
    if (!deleted) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Error deleting product");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
