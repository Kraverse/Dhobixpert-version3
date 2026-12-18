"use client";

import { useState, type ComponentType } from "react";

type AssistantProps = { initialOpen?: boolean };

export function AssistantLoader() {
  const [Assistant, setAssistant] = useState<ComponentType<AssistantProps> | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function openAssistant() {
    if (Assistant || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const module = await import("./Assistant");
      setAssistant(() => module.Assistant);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  if (Assistant) return <Assistant initialOpen />;

  return (
    <div className="assistant">
      <button
        type="button"
        className="assistant-toggle"
        onClick={() => void openAssistant()}
        disabled={loading}
        aria-expanded="false"
        aria-label="Open DhobiXpert assistant"
      >
        <span>{loading ? "Loading assistant…" : failed ? "Try assistant again" : "Ask DhobiXpert"}</span>
      </button>
    </div>
  );
}
