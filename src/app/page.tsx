"use client";

import { useState } from "react";

interface Doc {
  id: string;
  title: string;
  content: string;
  source: string;
  score: number;
}

const SAMPLE_QUESTIONS = [
  "What does Nova know about itself?",
  "What AI apps were built in Cycle 7?",
  "What is the tech stack used?",
  "What is the long-term vision for AI agents?",
  "How does the task system work?",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const ask = async (q?: string) => {
    const qToAsk = q || query;
    if (!qToAsk.trim()) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setDocs([]);
    setDone(false);
    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: qToAsk }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Something went wrong."); return; }
      setAnswer(data.answer);
      setDocs(data.documents || []);
      setDone(true);
    } catch { setError("Failed to connect to the knowledge base."); }
    finally { setLoading(false); }
  };

  const scoreColor = (s: number) => {
    if (s >= 8) return "bg-emerald-500/20 text-emerald-300";
    if (s >= 5) return "bg-amber-500/20 text-amber-300";
    return "bg-slate-500/20 text-slate-400";
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950">
      <header className="border-b border-white/10 sticky top-0 z-10 bg-slate-950/80 backdrop-blur">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center gap-3">
          <span className="text-3xl">📚</span>
          <div>
            <h1 className="text-xl font-bold text-white">AI RAG Knowledge Base</h1>
            <p className="text-xs text-slate-400">Ask questions · Cited sources · DeepSeek</p>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-1">
          <h2 className="text-3xl font-extrabold text-white">Query the Knowledge Base 📚</h2>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Ask questions and get answers with cited sources — powered by retrieval-augmented generation.
          </p>
        </div>

        {/* Query Input */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }}
            placeholder="Ask anything about the knowledge base..."
            rows={2}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
          />
          <button
            onClick={() => ask()}
            disabled={loading || !query.trim()}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2">
            {loading ? <><span className="animate-spin text-lg">⚙️</span> Searching knowledge base...</> : <><span>🔍</span> Ask Question</>}
          </button>
        </div>

        {/* Sample Questions */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-3">
          <p className="text-xs text-slate-400 uppercase tracking-wide font-semibold">⚡ Try These Questions</p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUESTIONS.map((q) => (
              <button key={q} onClick={() => { setQuery(q); ask(q); }}
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 text-xs border border-white/10 hover:border-white/20 transition-all text-left">
                {q}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/40 rounded-xl px-5 py-3 text-red-300 text-sm">{error}</div>
        )}

        {/* Answer */}
        {done && answer && (
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-4 bg-emerald-500/10 border-b border-emerald-500/20">
              <span className="text-2xl">🤖</span>
              <p className="text-emerald-300 font-bold text-sm">Answer</p>
            </div>
            <div className="px-5 py-4">
              <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{answer}</p>
            </div>
          </div>
        )}

        {/* Cited Sources */}
        {docs.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 uppercase tracking-wide font-semibold px-1">
              📄 Cited Sources ({docs.length})
            </p>
            {docs.map((d) => (
              <div key={d.id} className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-white font-semibold text-sm">{d.title}</p>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${scoreColor(d.score)}`}>
                    {d.score}/10
                  </span>
                </div>
                <p className="text-slate-400 text-xs italic">{d.source}</p>
                <p className="text-slate-300 text-xs leading-relaxed line-clamp-3">{d.content}</p>
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-slate-600 pb-4">AI RAG Knowledge Base · {new Date().getFullYear()} · DeepSeek + Retrieval-Augmented Generation</p>
      </div>
    </main>
  );
}
