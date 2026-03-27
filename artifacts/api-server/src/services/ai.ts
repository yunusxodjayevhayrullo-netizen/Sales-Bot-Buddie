import { openrouter } from "@workspace/integrations-openrouter-ai";
import { logger } from "../lib/logger";

const MODEL = "meta-llama/llama-3.3-70b-instruct";
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type IntentAnalysis = {
  intent: "buyer" | "reseller" | "confused" | "joking" | "aggressive" | "unclear";
  language: "uz" | "ru" | "en" | "mixed";
  goal: string;
};

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rawCall(
  messages: ChatMessage[],
  maxTokens: number,
  temperature = 0.7
): Promise<string> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const completion = await openrouter.chat.completions.create({
        model: MODEL,
        max_tokens: maxTokens,
        messages,
        temperature,
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) throw new Error("AI returned empty response");
      return content;
    } catch (err: unknown) {
      const isRateLimit =
        err instanceof Error &&
        (err.message.includes("429") ||
          err.message.toLowerCase().includes("rate limit"));
      const isLastAttempt = attempt === MAX_RETRIES;

      if (isLastAttempt) {
        logger.error({ err, attempt }, "AI call failed after all retries");
        throw err;
      }

      const delay = isRateLimit
        ? RETRY_DELAY_MS * attempt * 2
        : RETRY_DELAY_MS * attempt;
      logger.warn({ err, attempt, delay }, `AI call failed, retrying in ${delay}ms`);
      await sleep(delay);
    }
  }
  throw new Error("AI call failed");
}

export async function callAI(
  messages: ChatMessage[],
  options: { maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  return rawCall(messages, options.maxTokens ?? 600, options.temperature ?? 0.75);
}

export async function detectIntent(
  message: string,
  recentHistory: string
): Promise<IntentAnalysis> {
  const classifyPrompt = `You are a message classifier for an Uzbek clothing store chat. Classify this customer message.

Recent conversation:
${recentHistory || "(first message)"}

Customer message: "${message}"

Reply with ONLY a valid JSON object — no extra text, no markdown:
{
  "intent": "buyer" | "reseller" | "confused" | "joking" | "aggressive" | "unclear",
  "language": "uz" | "ru" | "en" | "mixed",
  "goal": "<one short sentence: what the user wants>"
}

Rules:
- buyer: wants to buy something (even if not sure what)
- reseller: asks for bulk/wholesale/lots of pieces
- confused: unclear what they want, random messages
- joking: making jokes, not serious
- aggressive: rude, complaining, threatening
- unclear: message makes no sense
- language: detect even broken/mixed text
- goal: short phrase like "buy a dress", "check price", "ask about sizes"`;

  try {
    const raw = await rawCall(
      [{ role: "user", content: classifyPrompt }],
      200,
      0.1
    );

    const jsonMatch = raw.match(/\{[\s\S]*?\}/);
    if (!jsonMatch) throw new Error("No JSON found in intent response");

    const parsed = JSON.parse(jsonMatch[0]) as Partial<IntentAnalysis>;

    const validIntents = ["buyer", "reseller", "confused", "joking", "aggressive", "unclear"];
    const validLangs = ["uz", "ru", "en", "mixed"];

    return {
      intent: validIntents.includes(parsed.intent ?? "") ? parsed.intent! : "buyer",
      language: validLangs.includes(parsed.language ?? "") ? parsed.language! : "uz",
      goal: parsed.goal || "buy clothes",
    };
  } catch (err) {
    logger.warn({ err }, "Intent detection failed, using defaults");
    return { intent: "buyer", language: "uz", goal: "buy clothes" };
  }
}

export const FALLBACK_RESPONSES: Record<string, Record<string, string>> = {
  uz: {
    error: "Kechirasiz, hozir texnik muammo bor. Biroz kutib, qayta yozing 🙏",
    timeout: "Kechikish yuz berdi. Xabaringizni qayta yuboring.",
  },
  ru: {
    error: "Извините, сейчас технические проблемы. Попробуйте ещё раз 🙏",
    timeout: "Произошла задержка. Пожалуйста, отправьте сообщение снова.",
  },
  en: {
    error: "Sorry, there's a technical issue right now. Please try again 🙏",
    timeout: "There was a delay. Please send your message again.",
  },
};

export function getFallback(type: "error" | "timeout", lang: string): string {
  const langKey = ["uz", "ru", "en"].includes(lang) ? lang : "uz";
  return FALLBACK_RESPONSES[langKey]![type]!;
}
