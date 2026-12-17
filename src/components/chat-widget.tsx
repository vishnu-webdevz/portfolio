"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Robot3D, RobotFace, type RobotMood } from "./robot-3d";

/* Floating "Ask about Vishnu" chat. Talks to /api/chat, which answers from the
   site's own content and saves the conversation to Supabase. */

const STORAGE_KEY = "chat-id";
const SUGGESTIONS = [
  "What does Vishnu work on now?",
  "Which tech does he use?",
  "Is he open to freelance work?",
  "Summarise his latest blog post",
];

function chatId() {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) return saved;
    const fresh = crypto.randomUUID();
    sessionStorage.setItem(STORAGE_KEY, fresh);
    return fresh;
  } catch {
    return crypto.randomUUID();
  }
}

// Turn bare URLs and emails in a reply into links.
function linkify(text: string): ReactNode[] {
  return text.split(/(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.]+)/g).map((chunk, i) => {
    if (/^https?:\/\//.test(chunk)) {
      const href = chunk.replace(/[.,;:!?]+$/, "");
      const internal = href.startsWith("https://vishnuvardhan.net");
      return (
        <a key={i} href={href} className="font-medium text-accent-text underline underline-offset-2" {...(internal ? {} : { target: "_blank", rel: "noreferrer" })}>
          {chunk}
        </a>
      );
    }
    if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(chunk)) {
      return (
        <a key={i} href={`mailto:${chunk}`} className="font-medium text-accent-text underline underline-offset-2">
          {chunk}
        </a>
      );
    }
    return chunk;
  });
}

function MessageBody({ message }: { message: UIMessage }) {
  return (
    <>
      {message.parts.map((part, i) => {
        if (part.type === "text") return <span key={i}>{linkify(part.text)}</span>;
        if (part.type === "tool-leaveMessage") {
          const done = part.state === "output-available" && (part.output as { saved?: boolean })?.saved;
          if (part.state === "output-available" || part.state === "output-error") {
            return (
              <span key={i} className="my-1 block rounded-md bg-accent-soft px-2.5 py-1.5 font-mono text-[11px] text-fg">
                {done ? "✓ Message sent to Vishnu" : "Couldn't send the message"}
              </span>
            );
          }
          return (
            <span key={i} className="my-1 block font-mono text-[11px] text-muted">
              Sending message…
            </span>
          );
        }
        return null;
      })}
    </>
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  // Not rendered, so a server/client difference here is harmless.
  const [id] = useState(() => (typeof window === "undefined" ? "" : chatId()));
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ id, messages }) => ({
          body: { id, messages, page: window.location.pathname },
        }),
      }),
    [],
  );

  const { messages, sendMessage, status, error, stop } = useChat({ id: id || undefined, transport });
  const busy = status === "submitted" || status === "streaming";

  // The robot waves for a moment when the chat opens or the button is hovered.
  const [hover, setHover] = useState(false);
  const [greeting, setGreeting] = useState(false);
  useEffect(() => {
    if (!open) return;
    const start = setTimeout(() => setGreeting(true), 0);
    const end = setTimeout(() => setGreeting(false), 1800);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [open]);
  const mood: RobotMood =
    status === "submitted" ? "thinking" : status === "streaming" ? "talking" : hover || greeting ? "wave" : "idle";

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function send(text: string) {
    const value = text.trim();
    if (!value || busy || !id) return;
    sendMessage({ text: value });
    setInput("");
  }

  const errorText = (() => {
    if (!error) return null;
    try {
      return (JSON.parse(error.message) as { error?: string }).error ?? null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          id="chat-panel"
          aria-label="Chat with Vishnu's assistant"
          className="flex h-[min(560px,calc(100dvh-8.5rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-line-strong bg-surface text-fg shadow-[var(--shadow)] sm:w-[380px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-line bg-bg-alt px-4 py-3">
            <div className="flex items-center gap-2.5">
              <RobotFace className="size-8 shrink-0" />
              <div>
                <p className="text-sm font-semibold leading-tight">Ask about Vishnu</p>
                <p className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
                  <span className={`size-1.5 rounded-full ${busy ? "animate-pulse bg-accent" : "bg-emerald-500"}`} aria-hidden="true" />
                  {status === "submitted" ? "Thinking…" : status === "streaming" ? "Typing…" : "Online · answers from this site"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-bg hover:text-fg"
              aria-label="Close chat"
            >
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-muted">
                  Hi! I can tell you about Vishnu&apos;s work, skills and blog, or pass him a message.
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => send(s)}
                      className="rounded-full border border-line px-3 py-1.5 text-left text-xs text-fg transition-colors hover:border-accent hover:bg-accent-soft"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex items-end justify-start gap-2"}>
                {m.role !== "user" && <RobotFace className="size-6 shrink-0" />}
                <p
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${
                    m.role === "user" ? "bg-accent text-accent-ink" : "bg-bg-alt text-fg ring-1 ring-line"
                  }`}
                >
                  <MessageBody message={m} />
                </p>
              </div>
            ))}

            {status === "submitted" && (
              <div className="flex items-end justify-start gap-2" aria-label="Assistant is thinking">
                <RobotFace className="size-6 shrink-0" />
                <span className="flex gap-1 rounded-lg bg-bg-alt px-3 py-3 ring-1 ring-line">
                  {[0, 150, 300].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d}ms` }} />
                  ))}
                </span>
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-md border border-line bg-bg-alt px-3 py-2 text-xs text-muted">
                {errorText ?? "Something went wrong. Please try again, or email vishnumaruthi21@gmail.com."}
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2 border-t border-line p-3"
          >
            <label htmlFor="chat-input" className="sr-only">
              Your question
            </label>
            <textarea
              id="chat-input"
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Ask a question…"
              className="max-h-28 min-h-10 flex-1 resize-none rounded-md border border-line bg-bg px-3 py-2 text-sm text-fg outline-none placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
            {busy ? (
              <button
                type="button"
                onClick={() => stop()}
                className="h-10 rounded-md border border-line px-3 text-sm font-medium text-fg hover:bg-bg-alt"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="h-10 rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink transition-opacity disabled:opacity-40"
              >
                Send
              </button>
            )}
          </form>
        </section>
      )}

      <div className="flex items-end gap-1">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            tabIndex={-1}
            className="relative mb-9 hidden rounded-2xl rounded-br-sm border border-line-strong bg-surface px-3.5 py-2 text-left text-sm text-fg shadow-[var(--shadow)] transition-transform hover:-translate-y-0.5 sm:block"
          >
            <span className="block font-semibold leading-tight">Hi! I&apos;m Vishnu&apos;s assistant</span>
            <span className="block text-xs text-muted">Ask me about his work →</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          onFocus={() => setHover(true)}
          onBlur={() => setHover(false)}
          aria-expanded={open}
          aria-controls="chat-panel"
          aria-label={open ? "Close chat" : "Chat with Vishnu's assistant"}
          className="group relative size-[88px] rounded-full outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg sm:size-24"
        >
          <span className="absolute inset-[10%] rounded-full bg-accent-soft ring-1 ring-accent/30 transition-colors group-hover:bg-accent/25" aria-hidden="true" />
          <Robot3D mood={mood} className="absolute inset-0" />
          {open && (
            <span className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-inverse text-inverse-fg shadow" aria-hidden="true">
              <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
              </svg>
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
