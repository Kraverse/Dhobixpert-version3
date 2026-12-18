"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import "./AdminAssistant.css";

type Message = { role: "user" | "assistant"; text: string };

const STARTERS = [
  "Give me today's business summary.",
  "Which pickups are overdue?",
  "Show me orders ready for delivery with dues.",
  "How much has been collected and how much is outstanding?",
];

export function AdminAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hi! I'm your DhobiXpert admin assistant. I can analyse recent bookings, pickup operations and stored payment summaries. Ask me a question to get started." },
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(question: string) {
    const message = question.trim();
    if (!message || loading) return;
    const history = messages.slice(-6).map((item) => ({ role: item.role, content: item.text }));
    setMessages((current) => [...current, { role: "user", text: message }]);
    setDraft("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Could not get a reply.");
      if (typeof data?.reply !== "string" || !data.reply) throw new Error("DhobiXpert AI returned an empty reply.");
      setMessages((current) => [...current, { role: "assistant", text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "DhobiXpert AI is unavailable. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <section className="admin-ai" aria-labelledby="admin-ai-title">
      <div className="admin-ai-heading">
        <div>
          <p className="admin-ai-eyebrow">DHOBIXPERT INTELLIGENCE</p>
          <h2 id="admin-ai-title">Ask DhobiXpert AI</h2>
          <p className="admin-ai-description">Ask about orders, pickups, payments and business performance.</p>
        </div>
        <span className="admin-ai-live">Live data · Read only</span>
      </div>
      <div className="admin-ai-body" ref={bodyRef} aria-live="polite">
        {messages.map((item, index) => (
          <div key={index} className={item.role === "user" ? "admin-ai-message admin-ai-user" : "admin-ai-message admin-ai-bot"}>
            {item.text}
          </div>
        ))}
        {loading && <div className="admin-ai-message admin-ai-bot">Checking your business data…</div>}
      </div>
      {messages.length === 1 && (
        <div className="admin-ai-starters">
          {STARTERS.map((item) => <button key={item} type="button" onClick={() => void ask(item)} disabled={loading}>{item}</button>)}
        </div>
      )}
      {error && <p className="admin-ai-error" role="alert">{error}</p>}
      <form className="admin-ai-form" onSubmit={submit}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={500} placeholder="Ask about your business…" aria-label="Ask DhobiXpert AI" disabled={loading} />
        <button type="submit" disabled={loading || !draft.trim()}>Ask AI</button>
      </form>
      <p className="admin-ai-footnote">Answers use the latest 250 bookings and stored payment summaries. Older records or legacy payment data may not be included.</p>
    </section>
  );
}
