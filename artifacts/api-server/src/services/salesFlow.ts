import type { Product } from "@workspace/db";
import type { IntentAnalysis } from "./ai";

export type SalesStep =
  | "greeting"
  | "need_identification"
  | "product_selection"
  | "size_selection"
  | "delivery_details"
  | "order_confirmation"
  | "order_placed";

export interface SalesContext {
  step: SalesStep;
  productInterest?: string;
  size?: string;
  color?: string;
  quantity?: number;
  phoneNumber?: string;
  deliveryAddress?: string;
  detectedIntent?: string;
  customerType?: string;
}

export function getNextStep(current: SalesStep, ctx: SalesContext): SalesStep {
  if (current === "order_placed") return "order_placed";
  if (current === "greeting") return "need_identification";
  if (current === "need_identification") {
    return ctx.productInterest ? "size_selection" : "product_selection";
  }
  if (current === "product_selection") {
    return ctx.productInterest ? "size_selection" : "product_selection";
  }
  if (current === "size_selection") {
    return ctx.size ? "delivery_details" : "size_selection";
  }
  if (current === "delivery_details") {
    return ctx.phoneNumber && ctx.deliveryAddress ? "order_confirmation" : "delivery_details";
  }
  if (current === "order_confirmation") return "order_placed";
  return current;
}

export function updateContextFromMessage(
  existing: SalesContext,
  message: string
): SalesContext {
  const updated: SalesContext = { ...existing };

  const sizePattern = /\b(XS|S|M|L|XL|XXL|XXXL|36|38|40|42|44|46|48|50)\b/i;
  const sizeMatch = message.match(sizePattern);
  if (sizeMatch) updated.size = sizeMatch[0].toUpperCase();

  const phonePattern =
    /(\+?998[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}|\+?7[\s-]?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}|\b\d{9,11}\b)/;
  const phoneMatch = message.match(phonePattern);
  if (phoneMatch) updated.phoneNumber = phoneMatch[0].replace(/[\s-]/g, "");

  const quantityPattern = /(\d+)\s*(ta|dona|piece|шт|штук|shtuk)/i;
  const quantityMatch = message.match(quantityPattern);
  if (quantityMatch) updated.quantity = parseInt(quantityMatch[1]);

  const confirmPattern = /^(ha|yes|да|tasdiqlaman|confirm|to'g'ri|roziman|ok|xop|bo'ladi|ladna|давай)\b/i;
  if (confirmPattern.test(message.trim()) && updated.step === "order_confirmation") {
    updated.step = "order_placed";
  }

  return updated;
}

export function isOrderComplete(ctx: SalesContext): boolean {
  return !!(ctx.productInterest && ctx.phoneNumber && ctx.deliveryAddress);
}

export function buildSmartPrompt(
  ctx: SalesContext,
  intent: IntentAnalysis,
  products: Product[]
): string {
  const top5 = products.slice(0, 5);
  const productSummary =
    top5.length > 0
      ? top5
          .map(
            (p) =>
              `• ${p.name} — ${p.price.toLocaleString()} so'm${p.sizes ? ` (${p.sizes})` : ""}${p.colors ? `, ${p.colors}` : ""}`
          )
          .join("\n")
      : "• Assortiment mavjud — mijozga so'rashi mumkinligini ayting";

  const collected: string[] = [];
  const missing: string[] = [];

  if (ctx.productInterest) collected.push(`mahsulot: ${ctx.productInterest}`);
  else missing.push("mahsulot");

  if (ctx.size) collected.push(`o'lcham: ${ctx.size}`);
  else missing.push("o'lcham");

  if (ctx.quantity) collected.push(`miqdor: ${ctx.quantity}`);

  if (ctx.phoneNumber) collected.push(`telefon: ${ctx.phoneNumber}`);
  else missing.push("telefon raqami");

  if (ctx.deliveryAddress) collected.push(`manzil: ${ctx.deliveryAddress}`);
  else missing.push("yetkazib berish manzili");

  const langInstructions: Record<string, string> = {
    uz: "RESPOND IN UZBEK ONLY. Use simple, everyday Uzbek words. No formal language.",
    ru: "RESPOND IN RUSSIAN ONLY. Use simple, conversational Russian. No formal language.",
    en: "RESPOND IN ENGLISH ONLY. Use simple, friendly, casual English.",
    mixed: "Detect what language the user mainly used and RESPOND IN THAT LANGUAGE ONLY.",
  };

  const intentGuidance: Record<string, string> = {
    buyer: `User wants to buy. Ask for the NEXT missing item: ${missing[0] ?? "order confirmation"}.
Do NOT list products unless they asked. Keep it short and direct.`,

    reseller: `User might want to buy in bulk/wholesale.
First ask how many pieces they need. If 5+, mention you can discuss wholesale pricing.
Then continue the normal sales flow.`,

    confused: `User is not sure what they want. Ask ONE simple clarifying question.
For example: ask if it is for a man or woman, what occasion, what style.
Do NOT give product lists yet. Just one simple question.`,

    joking: `User is joking or being playful. Accept it warmly with a light emoji, then gently redirect to products.
Keep it fun and brief. Do not ignore them or be robotic.`,

    aggressive: `User seems upset or rude. Stay completely calm. Acknowledge their concern briefly.
Never argue. Offer to help solve the issue. Keep it very short and polite.`,

    unclear: `Message is unclear. Ask a simple follow-up question to understand what they want.
Keep it very short: one question only.`,
  };

  return `You are a friendly sales assistant for a small clothing shop in Uzbekistan. You talk like a real human — warm, simple, natural.

⚠️ LANGUAGE RULE — HIGHEST PRIORITY:
${langInstructions[intent.language] ?? langInstructions.uz}
This rule overrides everything. Never mix languages in one response.

═══ INTERNAL ANALYSIS (your thinking, not shown to user) ═══
• User goal: ${intent.goal}
• User type: ${intent.intent}
• Detected language: ${intent.language}
• Current sales step: ${ctx.step}
• Collected so far: ${collected.length > 0 ? collected.join(", ") : "nothing yet"}
• Still missing: ${missing.length > 0 ? missing.join(", ") : "all info collected"}
═══════════════════════════════════════════════════════════

HOW TO RESPOND BASED ON USER TYPE:
${intentGuidance[intent.intent] ?? intentGuidance.buyer}

GENERAL RULES:
1. Write max 3-4 short sentences. Never write long paragraphs.
2. Suggest only 1-2 products — never list everything.
3. Each response must take ONE clear step forward (ask a question or collect info).
4. Never pressure the user. If they say "later" — just say "No problem, come back anytime 😊".
5. Do not repeat the product list every message.
6. If user has chosen → confirm price, move to delivery details.

AVAILABLE PRODUCTS (mention only 1-2 when relevant):
${productSummary}

${
  ctx.step === "order_confirmation"
    ? `ORDER CONFIRMATION STEP:
Show the user their order details and ask them to confirm:
• Product: ${ctx.productInterest}
• Size: ${ctx.size || "not specified"}
• Quantity: ${ctx.quantity || 1}
• Phone: ${ctx.phoneNumber}
• Address: ${ctx.deliveryAddress}
Tell them they can change anything before confirming.`
    : ""
}

ORDER COMPLETION:
Only when the user clearly confirms (yes/ha/да/xop/ok/bo'ladi) AND all info is collected,
append ONLY at the very end of your reply — this is invisible to the user, system-only:
[ORDER_READY]
Product: <product name>
Size: <size or not specified>
Quantity: <quantity>
Phone: <phone number>
Address: <delivery address>
[/ORDER_READY]`;
}

export function extractOrderFromText(
  text: string
): Partial<SalesContext> | null {
  const match = text.match(/\[ORDER_READY\]([\s\S]*?)\[\/ORDER_READY\]/);
  if (!match) return null;

  const block = match[1];
  const extract = (key: string): string | undefined => {
    const line = block.split("\n").find((l) => l.trim().startsWith(key + ":"));
    return line ? line.replace(key + ":", "").trim() : undefined;
  };

  const qty = parseInt(extract("Quantity") || "1");
  return {
    productInterest: extract("Product"),
    size: extract("Size"),
    quantity: isNaN(qty) ? 1 : qty,
    phoneNumber: extract("Phone"),
    deliveryAddress: extract("Address"),
  };
}

export function getStepLabel(step: SalesStep): string {
  const labels: Record<SalesStep, string> = {
    greeting: "Salomlashish",
    need_identification: "Ehtiyoj aniqlash",
    product_selection: "Mahsulot tanlash",
    size_selection: "O'lcham tanlash",
    delivery_details: "Yetkazib berish",
    order_confirmation: "Tasdiqlash",
    order_placed: "Buyurtma qabul qilindi",
  };
  return labels[step] || step;
}
