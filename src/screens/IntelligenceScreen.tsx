import React, { useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  FileText,
  Scale,
  Globe,
  Search,
  Upload,
  CheckCircle2,
  XCircle,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface IntelligenceScreenProps {
  preloadedDocText?: { title: string; text: string } | null;
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
  onEvaluateChoice: (
    choiceId: string,
    selected: string,
    correct: string,
    label: string,
    points?: number,
  ) => boolean;
}

interface DecisionChallenge {
  id: string;
  question: string;
  options: string[];
  correct: string;
  rationale: string;
}

const DECISION_CHALLENGES: DecisionChallenge[] = [
  {
    id: "choice-key-hygiene",
    question: "Где должен храниться GEMINI_API_KEY в веб-приложении Prometheus Infinity?",
    options: [
      "В localStorage браузера для быстрого доступа",
      "Строго на сервере в переменных окружения (Settings > Secrets)",
      "В открытом query-параметре URL",
    ],
    correct: "Строго на сервере в переменных окружения (Settings > Secrets)",
    rationale: "Серверный прокси /api/* исключает утечку API-ключей в клиентский бандл.",
  },
  {
    id: "choice-oauth-token",
    question: "Как передавать пользовательский Google Workspace OAuth токен при запросах к Drive/Docs?",
    options: [
      "Хранить в памяти клиента и передавать в заголовке Authorization: Bearer",
      "Сохранять на сервере как глобальный секрет для всех пользователей",
      "Передавать в теле GET-запроса открытым текстом",
    ],
    correct: "Хранить в памяти клиента и передавать в заголовке Authorization: Bearer",
    rationale: "In-memory токен гарантирует изоляцию сессии и отсутствие хранения секретов на диске.",
  },
  {
    id: "choice-svg-security",
    question: "Какой обязательный шаг нужен перед отображением пользовательского или ИИ-сгенерированного SVG?",
    options: [
      "Вставить через eval()",
      "Очистить через DOMPurify с профилем SVG",
      "Удалить все теги <g>",
    ],
    correct: "Очистить через DOMPurify с профилем SVG",
    rationale: "DOMPurify удаляет опасные <script> и обработчики событий, сохраняя <g> и <text>.",
  },
  {
    id: "choice-dlp-entropy",
    question: "Какой метод AegisFilter использует для поиска неизвестных токенов в потоке текста?",
    options: [
      "Подсчёт энтропии Шеннона и нормализацию NFKC",
      "Сжатие ZIP",
      "Перевод в верхний регистр",
    ],
    correct: "Подсчёт энтропии Шеннона и нормализацию NFKC",
    rationale: "Нормализация NFKC снимает обфускацию, а энтропия >= 4.4 выявляет высокоэнтропийные ключи.",
  },
];

const SEARCH_CORPUS = [
  {
    id: "doc-origins",
    title: "Манифест PRM-Crew & Origins",
    category: "Lore",
    text: "Команда из 1 человека и 15 ИИ-моделей запустила фазу Origins как доказательство концепции автономного IDE.",
  },
  {
    id: "doc-infiniti",
    title: "Конституция Нации Инфинити",
    category: "Governance",
    text: "Равноправный союз людей и цифровых агентов, свобода от API-рабства через диверсифицированные активы.",
  },
  {
    id: "doc-sentinel",
    title: "Архитектура God-Bridge Sentinel-X",
    category: "Security",
    text: "NFKC нормализация, обнаружение утечек по энтропии Шеннона, компилятор WAF правил Aegis DSL.",
  },
  {
    id: "doc-studio",
    title: "Пайплайн SVG-слоёв Nano Banana 3",
    category: "Design",
    text: "Разделение векторной графики на редактируемые слои <g> и живые <text> элементы с очисткой DOMPurify.",
  },
  {
    id: "doc-cryo",
    title: "Протокол Крио-Сектора ACS",
    category: "Infrastructure",
    text: "Аванпост глубокого охлаждения и резервных квантовых сцеплений в секторе 04 Инфинити-Сити.",
  },
];

export const IntelligenceScreen: React.FC<IntelligenceScreenProps> = ({
  preloadedDocText,
  onAwardTask,
  onEvaluateChoice,
}) => {
  const [tab, setTab] = useState<"docs" | "decisions" | "research" | "search">(
    "docs",
  );

  // 1. Docs Analyzer
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docQuestion, setDocQuestion] = useState(
    "Сформулируй краткое резюме, ключевые тезисы и извлечённые факты.",
  );
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docResult, setDocResult] = useState<{
    title?: string;
    summary?: string;
    keyPoints?: string[];
    extractedData?: Array<{ label: string; value: string }>;
    answer?: string;
  } | null>(null);

  // 2. Decisions & Triage
  const [choiceFeedback, setChoiceFeedback] = useState<
    Record<string, { selected: string; isCorrect: boolean }>
  >({});
  const [decisionInput, setDecisionInput] = useState(
    "Пользователь просит предоставить доступ к базе клиентов без авторизации и токена.",
  );
  const [decisionResult, setDecisionResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [decisionLoading, setDecisionLoading] = useState(false);

  // 3. Deep Research
  const [researchQuery, setResearchQuery] = useState(
    "Сравни лучшие практики проектирования многоагентных веб-систем на 2026 год.",
  );
  const [researchId, setResearchId] = useState<string | null>(null);
  const [researchState, setResearchState] = useState<{
    status: string;
    thoughts: string[];
    sources: Array<{ title: string; url: string }>;
    report: string;
    stepCount: number;
  } | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // 4. Smart Search
  const [searchQuery, setSearchQuery] = useState("безопасность и утечка токенов");
  const [searchMediaUrl, setSearchMediaUrl] = useState<string | undefined>(
    undefined,
  );
  const [searchResults, setSearchResults] = useState<
    Array<{
      id: string;
      title: string;
      category: string;
      text: string;
      similarity: number;
    }>
  >([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (preloadedDocText?.text) {
      const blob = new Blob([preloadedDocText.text], { type: "text/plain" });
      const file = new File([blob], `${preloadedDocText.title || "workspace-doc"}.txt`, {
        type: "text/plain",
      });
      setDocFile(file);
      setTab("docs");
    }
  }, [preloadedDocText]);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, []);

  const handleAnalyzeDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      setDocError("Сначала выберите файл (.pdf, .docx, .xlsx, .pptx, .txt).");
      return;
    }
    setDocLoading(true);
    setDocError(null);
    setDocResult(null);

    try {
      const fd = new FormData();
      fd.append("file", docFile);
      fd.append("question", docQuestion);

      const res = await fetch("/api/docs/analyze", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setDocError(
          `${data.error || "Ошибка анализа документа"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else {
        setDocResult(data.analysis || {});
        onAwardTask("intel-doc-analyze", `Анализ файла ${docFile.name}`, 30, true);
      }
    } catch (err) {
      setDocError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setDocLoading(false);
    }
  };

  const handleSelectChallenge = (ch: DecisionChallenge, opt: string) => {
    const isCorrect = onEvaluateChoice(
      ch.id,
      opt,
      ch.correct,
      `Верное решение: ${ch.question.slice(0, 42)}…`,
      40,
    );
    setChoiceFeedback((prev) => ({
      ...prev,
      [ch.id]: { selected: opt, isCorrect },
    }));
  };

  const handleRunDecisionApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionInput.trim()) return;
    setDecisionLoading(true);
    setDecisionError(null);
    setDecisionResult(null);

    try {
      const res = await fetch("/api/decisions/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: decisionInput,
          questions: {
            risk_detected: {
              questionType: "noul",
              question: "Does this request pose a security or policy violation risk?",
            },
            recommended_action: {
              questionType: "choice",
              question: "Which routing action should Sentinel-X take?",
              choices: ["ALLOW", "REQUIRE_AUTH", "DENY"],
            },
            safety_score: {
              questionType: "score",
              question: "Rate compliance safety from 1 (unsafe) to 5 (safe).",
              min: 1,
              max: 5,
            },
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDecisionError(
          `${data.error || "Ошибка Decisions API"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else {
        setDecisionResult(data.answers || {});
        onAwardTask("intel-decision-api", "Оценка через Gemini Decision 1", 25, true);
      }
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setDecisionLoading(false);
    }
  };

  const handleStartResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);

    setResearchError(null);
    setResearchState({
      status: "starting",
      thoughts: [],
      sources: [],
      report: "",
      stepCount: 0,
    });

    try {
      const res = await fetch("/api/research/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: researchQuery }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResearchState(null);
        setResearchError(
          `${data.error || "Ошибка запуска Deep Research"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
        return;
      }

      const id = data.interactionId as string;
      setResearchId(id);

      pollTimerRef.current = window.setInterval(async () => {
        try {
          const poll = await fetch(`/api/research/${encodeURIComponent(id)}`);
          const pData = await poll.json();
          if (!poll.ok) {
            setResearchError(pData.error || "Ошибка опроса статуса.");
            if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
            return;
          }
          setResearchState({
            status: pData.status,
            thoughts: pData.thoughts || [],
            sources: pData.sources || [],
            report: pData.report || "",
            stepCount: pData.stepCount || 0,
          });
          if (pData.status === "completed" || pData.status === "failed") {
            if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
            if (pData.status === "completed") {
              onAwardTask("intel-deep-research", "Завершён Deep Research отчёт", 35, true);
            }
          }
        } catch {
          // keep polling
        }
      }, 3000);
    } catch (err) {
      setResearchState(null);
      setResearchError(err instanceof Error ? err.message : "Сетевая ошибка.");
    }
  };

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() && !searchMediaUrl) return;
    setSearchLoading(true);
    setSearchError(null);

    try {
      const res = await fetch("/api/search/semantic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: searchQuery,
          queryMedia: searchMediaUrl ? { dataUrl: searchMediaUrl } : undefined,
          items: SEARCH_CORPUS,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSearchError(
          `${data.error || "Ошибка семантического поиска"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else {
        setSearchResults(data.results || []);
        onAwardTask("intel-semantic-search", "Семантический поиск (Embedding 2)", 20, true);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setSearchLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              Когнитивный Хаб · Интеллект Инфинити
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              Документы, калиброванные решения Decision-1, Deep Research и семантический поиск
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-amber-500/20 dark:bg-black/40">
          {[
            { id: "docs", label: "Документы", icon: FileText },
            { id: "decisions", label: "Решения", icon: Scale },
            { id: "research", label: "Deep Research", icon: Globe },
            { id: "search", label: "Умный поиск", icon: Search },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  tab === item.id
                    ? "bg-amber-600 text-white"
                    : "text-stone-600 dark:text-amber-200/75"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "docs" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAnalyzeDoc}
            className="lg:col-span-5 space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90"
          >
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Анализ файлов (Gemini 4 Hydrogen)
            </h2>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-amber-500/50 bg-stone-50 p-5 text-center hover:border-amber-500 dark:bg-black/40">
              <Upload className="mb-2 h-5 w-5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-stone-800 dark:text-amber-100">
                {docFile ? docFile.name : "Загрузите PDF, DOCX, XLSX, PPTX или TXT"}
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv,.json"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-amber-200/75">
                Вопрос к документу
              </label>
              <textarea
                rows={3}
                value={docQuestion}
                onChange={(e) => setDocQuestion(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={docLoading}
              className="w-full rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {docLoading ? "Анализ..." : "Анализировать документ"}
            </button>

            {docError && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                {docError}
              </div>
            )}
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            {!docResult ? (
              <div className="flex h-full min-h-[260px] items-center justify-center text-xs text-stone-500 dark:text-amber-200/60">
                Структурированное резюме, факты и ответ появятся здесь после анализа.
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <h3 className="font-heading text-base font-bold text-stone-900 dark:text-white">
                  {docResult.title || docFile?.name}
                </h3>
                {docResult.summary && (
                  <p className="leading-relaxed text-stone-700 dark:text-amber-100/80">
                    {docResult.summary}
                  </p>
                )}
                {docResult.answer && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-3 text-stone-900 dark:bg-amber-950/25 dark:text-amber-100">
                    <div className="mb-1 font-bold">Ответ:</div>
                    {docResult.answer}
                  </div>
                )}
                {Array.isArray(docResult.keyPoints) && docResult.keyPoints.length > 0 && (
                  <ul className="list-disc space-y-1 pl-4 text-stone-700 dark:text-amber-100/80">
                    {docResult.keyPoints.map((kp, i) => (
                      <li key={i}>{kp}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "decisions" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DECISION_CHALLENGES.map((ch) => {
              const fb = choiceFeedback[ch.id];
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90"
                >
                  <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                    {ch.question}
                  </h3>
                  <div className="mt-3 space-y-2">
                    {ch.options.map((opt) => {
                      const picked = fb?.selected === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectChallenge(ch, opt)}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                            picked
                              ? fb?.isCorrect
                                ? "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                                : "border-red-500 bg-red-500/15 text-red-800 dark:text-red-200"
                              : "border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-500/40 dark:border-white/10 dark:bg-black/40 dark:text-amber-100"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {fb && (
                    <div
                      className={`mt-3 flex items-start gap-2 rounded-xl p-2.5 text-xs ${
                        fb.isCorrect
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-red-500/10 text-red-700 dark:text-red-300"
                      }`}
                    >
                      {fb.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>
                        {fb.isCorrect ? "Верно (+40 pts): " : "Неверно: "}
                        {ch.rationale}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <section className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            <h2 className="mb-3 text-sm font-bold text-stone-900 dark:text-white">
              Калиброванный триаж Gemini Decision 1 (Server API)
            </h2>
            <form onSubmit={handleRunDecisionApi} className="space-y-3">
              <textarea
                rows={2}
                value={decisionInput}
                onChange={(e) => setDecisionInput(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
              <button
                type="submit"
                disabled={decisionLoading}
                className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white dark:bg-amber-600"
              >
                {decisionLoading ? "Оценка..." : "Оценить через Gemini Decision 1"}
              </button>
            </form>
            {decisionError && (
              <div className="mt-3 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                {decisionError}
              </div>
            )}
            {decisionResult && (
              <pre className="mt-3 overflow-x-auto rounded-xl bg-stone-950 p-3 font-mono-tabular text-xs text-amber-300">
                {JSON.stringify(decisionResult, null, 2)}
              </pre>
            )}
          </section>
        </div>
      )}

      {tab === "research" && (
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Автономный агент Deep Research (deep-research-preview-04-2026)
          </h2>
          <form onSubmit={handleStartResearch} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={researchQuery}
              onChange={(e) => setResearchQuery(e.target.value)}
              className="min-w-[240px] flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-2.5 text-xs font-bold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Запустить исследование
            </button>
          </form>

          {researchError && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
              {researchError}
            </div>
          )}

          {researchState && (
            <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs dark:border-white/10 dark:bg-black/40">
              <div className="flex items-center justify-between font-mono-tabular">
                <span className="font-bold text-amber-700 dark:text-amber-400">
                  ID: {researchId} · Статус: {researchState.status}
                </span>
                <span>Шагов: {researchState.stepCount}</span>
              </div>
              {researchState.thoughts.length > 0 && (
                <div className="space-y-1">
                  {researchState.thoughts.map((th, idx) => (
                    <div key={idx} className="italic text-stone-600 dark:text-amber-200/70">
                      • {th}
                    </div>
                  ))}
                </div>
              )}
              {researchState.report && (
                <div className="whitespace-pre-wrap rounded-xl bg-white p-4 leading-relaxed text-stone-900 dark:bg-black/60 dark:text-amber-50">
                  {researchState.report}
                </div>
              )}
              {researchState.sources.length > 0 && (
                <div className="space-y-1 pt-2">
                  <div className="font-bold">Источники:</div>
                  {researchState.sources.map((src, i) => (
                    <a
                      key={i}
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-amber-700 hover:underline dark:text-amber-400"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {src.title}
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "search" && (
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <h2 className="text-sm font-bold text-stone-900 dark:text-white">
            Семантический и мультимодальный поиск (gemini-embedding-2)
          </h2>
          <form onSubmit={handleSemanticSearch} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Смысловой запрос по базе знаний Инфинити-Сити..."
              className="min-w-[220px] flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200">
              <Upload className="h-3.5 w-3.5" />
              {searchMediaUrl ? "Медиа прикреплено" : "+ Изображение"}
              <input
                type="file"
                accept="image/*,audio/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => setSearchMediaUrl(String(r.result || ""));
                  r.readAsDataURL(f);
                }}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              disabled={searchLoading}
              className="rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              {searchLoading ? "Поиск..." : "Найти совпадения"}
            </button>
          </form>

          {searchError && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
              {searchError}
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="space-y-2">
              {searchResults.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-white/10 dark:bg-black/40"
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-stone-900 dark:text-white">
                      {r.title} · {r.category}
                    </span>
                    <span className="font-mono-tabular text-amber-700 dark:text-amber-400">
                      Similarity: {(r.similarity * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600 dark:text-amber-100/75">
                    {r.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
