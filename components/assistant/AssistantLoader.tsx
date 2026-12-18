"use client";

import { useState, type ComponentType } from "react";
import "./assistant.css";

type AssistantProps = { initialOpen?: boolean };

export function AssistantLoader() {
  const [Assistant, setAssistant] = useState<ComponentType<AssistantProps> | null>(null);
  const [loading, setLoading] = useState(false);

  async function openAssistant() {
    if (Assistant || loading) return;
    setLoading(true);
    try {
      const module = await import("./Assistant");
      setAssistant(() => module.Assistant);
    } finally {
      setLoading(false);
    }
  }

  if (Assistant) return <Assistant initialOpen />;

  return (
    <button
      type="button"
      className="assistant-toggle"
      onClick={() => void openAssistant()}
      disabled={loading}
      aria-label="Open DhobiXpert assistant"
    >
      <span aria-hidden="true">✦</span>
      <span>{loading ? "Loading assistant…" : "Ask DhobiXpert"}</span>
    </button>
  );
}
