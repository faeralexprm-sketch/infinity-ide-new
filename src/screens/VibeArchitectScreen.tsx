import React, { useEffect, useState } from "react";
import { BookOpen, Star, Search, Copy, Check, Send, Sparkles, KeyRound } from "lucide-react";

interface VibeArchitectScreenProps {
  secretFound: boolean;
  onDiscoverSecret: (secretId: string) => void;
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
}

interface PatternCard {
  id: string;
  title: string;
  category: "Architecture" | "Security" | "UI/3D" | "Agents";
  summary: string;
  snippet: string;
}

const PATTERNS: PatternCard[] = [
  {
    id: "dual-theme-tokens",
    title: "Dual-Theme Obsidian & Amber Tokens",
    category: "UI/3D",
    summary: "Токены светлой и тёмной палитры без дублирования логики компонентов.",
    snippet: `@custom-variant dark (&:where(.dark, .dark *));
:root { --bg-canvas: #f6f3ed; --accent-primary: #c2410c; }
html.dark { --bg-canvas: #050403; --accent-primary: #ff6c00; }`,
  },
  {
    id: "server-proxy-gemini",
    title: "Zero-Leak Server Proxy для Gemini API",
    category: "Security",
    summary: "Хранение GEMINI_API_KEY строго на сервере с передачей ошибок клиенту.",
    snippet: `const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const response = await ai.models.generateContent({ model: "gemini-4-hydrogen", contents });`,
  },
  {
    id: "svg-dompurify-layer",
    title: "Sanitized Editable SVG Layers",
    category: "UI/3D",
    summary: "Безопасная обработка векторных слоёв <g> и <text> через DOMPurify.",
    snippet: `const clean = DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });`,
  },
  {
    id: "decision-rubric-gate",
    title: "Calibrated Decision-1 Rubric Gate",
    category: "Agents",
    summary: "Детерминированная классификация и оценка ответов по шкале score/choice.",
    snippet: `const result = await decisionsAi.decisions.create({
  model: "gemini-decision-1", input, questions
});`,
  },
  {
    id: "aegis-entropy-dlp",
    title: "Aegis NFKC + Shannon Entropy DLP",
    category: "Security",
    summary: "Выявление скрытых токенов и XSS-векторов до попадания в память агента.",
    snippet: `const normalized = input.normalize("NFKC").replace(/[\\u200B-\\u200D\\uFEFF]/g, "");`,
  },
  {
    id: "recursive-plan-card",
    title: "Human-in-the-Loop PlanCard Loop",
    category: "Architecture",
    summary: "Утверждение или отклонение шагов агента с живым статусом выполнения.",
    snippet: `type PlanStepStatus = "queued" | "running" | "done";`,
  },
];

const FAVS_KEY = "va:favs";

export const VibeArchitectScreen: React.FC<VibeArchitectScreenProps> = ({
  secretFound,
  onDiscoverSecret,
  onAwardTask,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chatPrompt, setChatPrompt] = useState("");
  const [chatReply, setChatReply] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  const toggleFav = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
      onAwardTask("vibe-copy-snippet", "Использование архитектурного сниппета", 10, true);
    } catch {
      // ignore
    }
  };

  const handleAskArchitect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatPrompt.trim()) return;
    setChatLoading(true);
    setChatError(null);
    setChatReply(null);
    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: chatPrompt,
          systemInstruction:
            "Ты — Vibe Architect системы Prometheus Infinity. Помогай проектировать чистые паттерны, интерфейсы и архитектуру.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(`${data.error || "Ошибка запроса"}${data.hint ? ` (${data.hint})` : ""}`);
      } else {
        setChatReply(data.text);
        onAwardTask("vibe-architect-consult", "Консультация Vibe Architect", 20, true);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setChatLoading(false);
    }
  };

  const filtered = PATTERNS.filter((p) => {
    const matchCat = category === "All" || p.category === category;
    const matchQ =
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.summary.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              Vibe Architect · Кодекс Паттернов
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              Эталонные паттерны экосистемы, избранное ({favorites.length}) и советник по архитектуре
            </p>
          </div>
        </div>

        {favorites.length >= 3 && (
          <button
            type="button"
            onClick={() => onDiscoverSecret("secret-vibe-monolith")}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
          >
            {secretFound ? (
              <Sparkles className="h-4 w-4 text-emerald-500" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            {secretFound ? "Шифр Кодекса раскрыт (+75 pts)" : "Раскрыть шифр Кодекса"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по паттернам..."
            aria-label="Поиск по паттернам"
            className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-[#0c0705] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", "Architecture", "Security", "UI/3D", "Agents"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                category === cat
                  ? "bg-amber-600 text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:border-amber-500/40 dark:border-amber-500/20 dark:bg-[#0c0705] dark:text-amber-200/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((p) => {
          const isFav = favorites.includes(p.id);
          return (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      {p.category}
                    </span>
                    <h2 className="mt-0.5 text-sm font-bold text-stone-900 dark:text-white">
                      {p.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFav(p.id)}
                    aria-label={isFav ? "Убрать из избранного" : "Добавить в избранное"}
                    className={`rounded-lg border p-1.5 transition ${
                      isFav
                        ? "border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "border-stone-200 text-stone-400 hover:text-amber-600 dark:border-white/10"
                    }`}
                  >
                    <Star className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                  </button>
                </div>

                <p className="mt-2 text-xs text-stone-600 dark:text-amber-100/75">
                  {p.summary}
                </p>

                <pre className="mt-3 overflow-x-auto rounded-xl border border-stone-200 bg-stone-950 p-3 font-mono-tabular text-[11px] text-amber-200 dark:border-amber-500/20">
                  {p.snippet}
                </pre>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleCopy(p.id, p.snippet)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-600 dark:text-amber-400"
                >
                  {copiedId === p.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Скопировано
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Копировать код
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <h2 className="mb-3 text-sm font-bold text-stone-900 dark:text-white">
          Спросить ИИ-Архитектора (Gemini 4 Hydrogen)
        </h2>
        <form onSubmit={handleAskArchitect} className="flex gap-2">
          <input
            type="text"
            value={chatPrompt}
            onChange={(e) => setChatPrompt(e.target.value)}
            placeholder="Например: Как спроектировать безопасный потоковый мост между агентами?"
            className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
          />
          <button
            type="submit"
            disabled={chatLoading || !chatPrompt.trim()}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {chatLoading ? "Анализ..." : "Запросить"}
          </button>
        </form>

        {chatError && (
          <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
            {chatError}
          </div>
        )}
        {chatReply && (
          <div className="mt-3 whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed text-stone-800 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-100">
            {chatReply}
          </div>
        )}
      </section>
    </div>
  );
};
