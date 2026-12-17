import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { chatInstructions } from "@/lib/chat-knowledge";
import { getSupabase } from "@/lib/supabase";
import { site } from "@/content";

export const maxDuration = 60;

// Free by default: Google's Gemini API free tier (no card needed) when
// GOOGLE_GENERATIVE_AI_API_KEY is set. Without it, falls back to Vercel AI Gateway.
// Set CHAT_MODEL to switch models without a code change.
function chatModel() {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) return google(process.env.CHAT_MODEL ?? "gemini-flash-lite-latest");
  return process.env.CHAT_MODEL ?? "anthropic/claude-haiku-5.5";
}
const MAX_HISTORY = 20; // messages sent to the model
const MAX_TEXT = 2000; // characters per visitor message
const MAX_TURNS = 40; // visitor messages per conversation

const bodySchema = z.object({
  id: z.string().min(8).max(64),
  messages: z.array(z.custom<UIMessage>()).min(1),
  page: z.string().max(200).optional(),
});

function textOf(message: UIMessage): string {
  return message.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join("")
    .trim();
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const { id, page } = parsed.data;
  const messages = parsed.data.messages.slice(-MAX_HISTORY);

  const last = messages[messages.length - 1];
  const question = last.role === "user" ? textOf(last) : "";
  if (!question) return Response.json({ error: "Empty message" }, { status: 400 });
  if (question.length > MAX_TEXT) {
    return Response.json({ error: `Please keep messages under ${MAX_TEXT} characters.` }, { status: 413 });
  }

  const db = getSupabase();
  if (db) {
    const { count } = await db
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", id)
      .eq("role", "user");
    if ((count ?? 0) >= MAX_TURNS) {
      return Response.json(
        { error: `This chat has reached its limit. Email ${site.email} to keep talking.` },
        { status: 429 },
      );
    }
    // Save the visitor's message first, so the conversation row exists before the reply is saved.
    const conv = await db
      .from("chat_conversations")
      .upsert({ id, page: page ?? null, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (conv.error) console.error("[chat] save conversation:", conv.error.message);
    else {
      const res = await db.from("chat_messages").insert({ conversation_id: id, role: "user", content: question });
      if (res.error) console.error("[chat] save message:", res.error.message);
    }
  }

  const result = streamText({
    model: chatModel(),
    instructions: chatInstructions(),
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 600,
    // Fail fast instead of waiting out a rate limit until the function times out.
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(30_000),
    onError: ({ error }) => console.error("[chat] model error:", error),
    stopWhen: isStepCount(3),
    tools: {
      leaveMessage: {
        description:
          "Pass a message from the visitor on to Vishnu. Only call this once you have the visitor's name, a real email address and their message.",
        inputSchema: z.object({
          name: z.string().min(1).max(120),
          email: z.email().max(200),
          message: z.string().min(1).max(4000),
        }),
        execute: async ({ name, email, message }) => {
          if (!db) return { saved: false, note: "Message storage is offline. Ask the visitor to email Vishnu directly." };
          const { error } = await db.from("chat_leads").insert({ conversation_id: id, name, email, message });
          if (error) {
            console.error("[chat] save lead:", error.message);
            return { saved: false, note: "Saving failed. Ask the visitor to email Vishnu directly." };
          }
          return { saved: true };
        },
      },
    },
    onFinish: async ({ text }) => {
      if (!db || !text.trim()) return;
      const { error } = await db.from("chat_messages").insert({ conversation_id: id, role: "assistant", content: text });
      if (error) console.error("[chat] save reply:", error.message);
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
