"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { CUSTOMER_QUICK_QUESTIONS } from "@/lib/assistant";

type Message = { role: "user" | "assistant"; text: string };

const WELCOME: Message = {
  role: "assistant",
  text: "Hi! I can help with prices, pickup areas, payment and how booking works. Ask me anything, or try a question below.",
};

const TROUBLE_REPLY = "I'm having trouble replying right now. Please WhatsApp or call us instead.";

/**
 * Floating "Ask DhobiXpert" chat. Answers come from /api/assistant, which
 * uses Groq when a key is configured and a built-in FAQ otherwise.
 */
export function Assistant({ initialOpen = false }: { initialOpen?: boolean } = {}) {
  const [open, setOpen] = useState(initialOpen);
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || loading) return;
    const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.text }));
    setDraft("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json().catch(() => null);
      const reply = typeof data?.reply === "string" && data.reply ? data.reply : TROUBLE_REPLY;
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: TROUBLE_REPLY }]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(draft);
  }

  return (
    <div className="assistant">
      {open && (
        <div className="assistant-panel" role="dialog" aria-label="DhobiXpert assistant">
          <div className="assistant-head">
            <div>
              <strong>Ask DhobiXpert</strong>
              <span className="assistant-sub">Prices, pickup and booking help</span>
            </div>
            <button
              type="button"
              className="assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="assistant-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={`assistant-msg ${m.role === "user" ? "me" : "bot"}`}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div className="assistant-msg bot assistant-typing" aria-live="polite" aria-label="Thinking">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>
          {messages.length < 3 && (
            <div className="assistant-chips">
              {CUSTOMER_QUICK_QUESTIONS.map((q) => (
                <button key={q} type="button" onClick={() => ask(q)} disabled={loading}>
                  {q}
                </button>
              ))}
            </div>
          )}
          <form className="assistant-input" onSubmit={onSubmit}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your question"
              aria-label="Your question"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !draft.trim()} aria-label="Send">
              <Icon name="send" size={18} />
            </button>
          </form>
        </div>
      )}
      <button
        type="button"
        className="assistant-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <Icon name={open ? "close" : "chat"} size={22} />
        <span>Ask DhobiXpert</span>
      </button>
    </div>
  );
}
