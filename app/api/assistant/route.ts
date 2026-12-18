import { NextResponse } from "next/server";
import { buildCustomerSystemPrompt, customerFallbackAnswer } from "@/lib/assistant";
import { rateLimitResponse } from "@/lib/rate-limit";

export const runtime = "nodejs";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const MAX_MESSAGE = 500;
const MAX_HISTORY = 6;

type ChatTurn = { role: "user" | "assistant"; content: string };

function cleanHistory(value: unknown): ChatTurn[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, MAX_MESSAGE) }));
}

export async function POST(request: Request) {
  const limited = await rateLimitResponse(request, { key: "customer-ai", limit: 8, windowMs: 5 * 60_000 });
  if (limited) return limited;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body with a message." }, { status: 400 });
  }

  const input = body as { message?: unknown; history?: unknown };
  const message = typeof input.message === "string" ? input.message.trim().slice(0, MAX_MESSAGE) : "";
  if (!message) {
    return NextResponse.json({ error: "Message is required." }, { status: 400 });
  }
  const history = cleanHistory(input.history);

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    // No key yet: answer from the built-in rules so the chat still works.
    return NextResponse.json({ reply: customerFallbackAnswer(message), source: "fallback" });
  }

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        max_tokens: 300,
        messages: [
          { role: "system", content: buildCustomerSystemPrompt() },
          ...history,
          { role: "user", content: message },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      throw new Error(`Groq responded with ${response.status}`);
    }
    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("Groq returned an empty reply.");
    return NextResponse.json({ reply, source: "groq" });
  } catch (error) {
    console.error("Groq assistant error:", error);
    return NextResponse.json({ reply: customerFallbackAnswer(message), source: "fallback" });
  }
}
