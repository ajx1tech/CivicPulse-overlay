'use client';

import { useState } from 'react';
import { askCivicPulse } from '@/lib/officialsChatApi';

type Message = { role: 'user' | 'assistant'; text: string };

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async () => {
    const question = input.trim();
    if (!question) return;
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);
    setError(null);
    try {
      const answer = await askCivicPulse(question);
      setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong asking that.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-20 flex w-full max-w-sm flex-col border-l border-ink/10 bg-paper shadow-xl">
      <div className="flex items-center justify-between border-b border-ink/10 p-4">
        <p className="font-display text-xl font-bold uppercase text-ink">Ask CivicPulse</p>
        <button type="button" onClick={onClose} aria-label="Close chat" className="text-ink/40 hover:text-ink">
          ×
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="font-mono text-xs text-ink/40">
            Try "top issues in ward-3 this month" or "what's the SLA for a water leak?"
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`rounded-sm p-3 text-sm ${
              m.role === 'user' ? 'ml-6 bg-concrete text-ink' : 'mr-6 border border-ink/10 bg-paper text-ink/90'
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <p className="font-mono text-xs text-ink/40">Thinking…</p>}
        {error && <p className="text-xs text-ember">{error}</p>}
      </div>

      <div className="flex gap-2 border-t border-ink/10 p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
          placeholder="Ask a question…"
          className="flex-1 rounded-sm border border-ink/20 bg-concrete px-3 py-2 text-sm focus:border-hazard focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAsk}
          disabled={loading}
          className="rounded-sm bg-hazard px-4 py-2 font-display font-bold uppercase text-ink disabled:opacity-40"
        >
          Ask
        </button>
      </div>
    </div>
  );
}
