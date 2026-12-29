"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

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
              <span key={i} className="my-1 block rounded-md bg-accent-soft px-2.5 py-1.5 text-xs text-fg">
                {done ? "✓ Message sent to Vishnu" : "Couldn't send the message"}
              </span>
            );
          }
          return (
            <span key={i} className="my-1 block text-xs text-muted">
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
  const panelRef = useRef<HTMLElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const launcher = launcherRef.current;
    // Wait until the panel has started to appear: hidden elements cannot take focus.
    const focusTimer = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 80);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      // Don't leave focus inside the hidden panel: hand it back to the button.
      if (panel?.contains(document.activeElement)) launcher?.focus({ preventScroll: true });
    };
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
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {/* Stays mounted so it can animate: slides up from the button when opening,
          back down when closing. "invisible" also hides it from keyboard and
          screen readers while closed. */}
      <section
          ref={panelRef}
          id="chat-panel"
          aria-label="Chat with Vishnu's assistant"
          aria-hidden={!open}
          className={`absolute bottom-full right-0 mb-3 flex h-[min(560px,calc(100dvh-8.5rem))] w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-xl border border-line-strong bg-surface text-fg shadow-[var(--shadow)] transition-[opacity,translate,scale,visibility] motion-reduce:transition-none sm:w-[380px] ${
            open
              ? "visible translate-y-0 scale-100 opacity-100 duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "pointer-events-none invisible translate-y-8 scale-95 opacity-0 duration-200 ease-in"
          }`}
        >
          <header className="flex items-center justify-between gap-3 border-b border-line bg-bg-alt px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div>
                <p className="text-sm font-semibold leading-tight text-fg">Ask about Vishnu</p>
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <span className={`size-1.5 rounded-full ${busy ? "animate-pulse bg-accent" : "bg-emerald-500"}`} aria-hidden="true" />
                  {status === "submitted" ? "Thinking…" : status === "streaming" ? "Typing…" : "Answers from this site"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-bg hover:text-fg"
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
                      className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-left text-xs text-fg transition-colors hover:border-accent hover:bg-accent-soft"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex items-end justify-start gap-2"}>
                <p
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 ${
                    m.role === "user" ? "bg-accent text-accent-ink" : "bg-bg-alt text-fg"
                  }`}
                >
                  <MessageBody message={m} />
                </p>
              </div>
            ))}

            {status === "submitted" && (
              <div className="flex items-end justify-start gap-2" aria-label="Assistant is thinking">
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
                className="cursor-pointer h-10 rounded-md border border-line px-3 text-sm font-medium text-fg hover:bg-bg-alt"
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="cursor-pointer h-10 rounded-md bg-accent px-4 text-sm font-semibold text-accent-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                Send
              </button>
            )}
          </form>
        </section>

      <button
        type="button"
        ref={launcherRef}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? "Close chat" : "Ask about my work"}
        className="btn ml-auto cursor-pointer gap-2.5 rounded-full shadow-[var(--shadow)] max-sm:size-[52px] max-sm:justify-center max-sm:p-0"
      >
        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3.05A2.5 2.5 0 0 1 3 11.5z" />}
        </svg>
        <span className="max-sm:hidden">{open ? "Close" : "Ask about my work"}</span>
      </button>
    </div>
  );
}
