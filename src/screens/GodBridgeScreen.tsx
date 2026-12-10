import React, { useState } from "react";
import { ShieldAlert, ScanSearch, LockKeyhole, Trash2, Bot, Sparkles } from "lucide-react";
import {
  compileNLToAegisWAF,
  scanAndMaskDLP,
  type CompiledWafRule,
  type DlpScanResult,
} from "../utils/aegisFilter";

interface GodBridgeScreenProps {
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
  secretFound: boolean;
  onDiscoverSecret: (secretId: string) => void;
}

interface TelemetryLog {
  id: string;
  level: "INFO" | "WARN" | "CRIT";
  message: string;
  time: string;
}

const SWARM_AGENTS = [
  { id: "sentinel-alpha", name: "Sentinel-Alpha", role: "DLP Entropy Guard", load: "18%" },
  { id: "watchtower-02", name: "Watchtower-02", role: "WAF Edge Compiler", load: "31%" },
  { id: "cipher-mesh", name: "Cipher-Mesh", role: "AES-GCM Broker", load: "12%" },
  { id: "nfkc-shield", name: "NFKC-Shield", role: "Prompt Injection Filter", load: "9%" },
];

export const GodBridgeScreen: React.FC<GodBridgeScreenProps> = ({
  onAwardTask,
  secretFound,
  onDiscoverSecret,
}) => {
  const [dlpInput, setDlpInput] = useState("");
  const [dlpResult, setDlpResult] = useState<DlpScanResult | null>(null);
  const [wafPrompt, setWafPrompt] = useState(
    "Блокировать SQL инъекции и высокие запросы на /api/*",
  );
  const [wafRules, setWafRules] = useState<CompiledWafRule[]>([]);
  const [logs, setLogs] = useState<TelemetryLog[]>([
    {
      id: "log-1",
      level: "INFO",
      message: "Контур God-Bridge синхронизирован с периметром Инфинити-Сити.",
      time: "00:01:12",
    },
  ]);

  const appendLog = (level: TelemetryLog["level"], message: string) => {
    setLogs((prev) => [
      {
        id: "l-" + Date.now() + Math.random().toString(36).slice(2, 5),
        level,
        message,
        time: new Date().toLocaleTimeString("ru-RU"),
      },
      ...prev.slice(0, 24),
    ]);
  };

  const handleScanDlp = () => {
    if (!dlpInput.trim()) return;
    const res = scanAndMaskDLP(dlpInput);
    setDlpResult(res);

    if (dlpInput.toUpperCase().includes("PRM-ORIGINS-LOCK")) {
      onDiscoverSecret("secret-sentinel-vault");
      appendLog("INFO", "Обнаружен контрольный ключ стража PRM-ORIGINS-LOCK (+75 pts).");
    } else if (res.blocked || res.threats.length > 0) {
      appendLog("CRIT", `DLP перехватил угрозы: ${res.threats.join(", ")}`);
    } else {
      appendLog("INFO", "DLP-сканирование завершено чисто.");
    }
    onAwardTask("godbridge-dlp-scan", "Проверка DLP-контура в God-Bridge", 15, true);
  };

  const handleCompileWaf = () => {
    if (!wafPrompt.trim()) return;
    const compiled = compileNLToAegisWAF(wafPrompt);
    setWafRules((prev) => [compiled, ...prev]);
    appendLog("WARN", `Скомпилировано WAF правило ${compiled.id} (${compiled.action}).`);
    onAwardTask("godbridge-waf-compile", `Компиляция WAF правила ${compiled.id}`, 20, false);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              God-Bridge · Контур Безопасности Sentinel-X
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              AegisFilter DLP (энтропия Шеннона + NFKC), WAF DSL компилятор и рой Watchtower
            </p>
          </div>
        </div>
        {secretFound && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Ключ Стража активирован (+75 pts)
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex items-center gap-2">
            <ScanSearch className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              AegisFilter DLP & Entropy Scanner
            </h2>
          </div>

          <textarea
            rows={4}
            value={dlpInput}
            onChange={(e) => setDlpInput(e.target.value)}
            placeholder="Вставьте текст, токен, <script> или контрольную фразу PRM-ORIGINS-LOCK..."
            aria-label="Текст для DLP-проверки"
            className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 font-mono-tabular text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-amber-100"
          />

          <button
            type="button"
            onClick={handleScanDlp}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2 text-xs font-bold text-white hover:brightness-110"
          >
            Проверить пакет
          </button>

          {dlpResult && (
            <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-amber-500/20 dark:bg-black/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-stone-900 dark:text-white">
                  Статус: {dlpResult.blocked ? "БЛОКИРОВАНО" : dlpResult.sanitized ? "ОЧИЩЕНО" : "ЧИСТО"}
                </span>
                <span className="font-mono-tabular text-amber-700 dark:text-amber-400">
                  Max Entropy: {dlpResult.maxEntropy}
                </span>
              </div>
              {dlpResult.threats.length > 0 && (
                <div className="text-red-700 dark:text-red-300">
                  Обнаружено: {dlpResult.threats.join(" · ")}
                </div>
              )}
              <div className="rounded-lg bg-white p-2 font-mono-tabular text-[11px] text-stone-800 dark:bg-black/60 dark:text-amber-100">
                {dlpResult.cleanText}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex items-center gap-2">
            <LockKeyhole className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              NL → Aegis DSL WAF Компилятор
            </h2>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={wafPrompt}
              onChange={(e) => setWafPrompt(e.target.value)}
              aria-label="Описание правила WAF на естественном языке"
              className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
            />
            <button
              type="button"
              onClick={handleCompileWaf}
              className="whitespace-nowrap shrink-0 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              Компилировать (+20 pts)
            </button>
          </div>

          <div className="max-h-56 space-y-2 overflow-y-auto">
            {wafRules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500 dark:border-white/15 dark:text-amber-200/50">
                Скомпилированные правила Aegis DSL появятся здесь.
              </div>
            ) : (
              wafRules.map((rule) => (
                <pre
                  key={rule.id}
                  className="whitespace-pre-wrap break-words rounded-xl border border-stone-200 bg-stone-950 p-3 font-mono-tabular text-[11px] text-amber-300 dark:border-amber-500/20"
                >
                  {rule.dsl}
                </pre>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
            <Bot className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Рой агентов Watchtower
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {SWARM_AGENTS.map((ag) => (
              <div
                key={ag.id}
                className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-white">
                  <span>{ag.name}</span>
                  <span className="font-mono-tabular text-amber-700 dark:text-amber-400">
                    {ag.load}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-stone-500 dark:text-amber-200/65">
                  {ag.role}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-900 dark:text-white">
              Телеметрия периметра
            </h2>
            <button
              type="button"
              onClick={() => setLogs([])}
              className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:text-amber-200/60 dark:hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Очистить
            </button>
          </div>

          <div className="max-h-44 space-y-1.5 overflow-y-auto font-mono-tabular text-xs">
            {logs.length === 0 ? (
              <div className="text-stone-500 dark:text-amber-200/50">Журнал пуст.</div>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-start justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/5"
                >
                  <span className="text-stone-800 dark:text-amber-100">
                    [{l.level}] {l.message}
                  </span>
                  <span className="shrink-0 text-[10px] text-stone-500 dark:text-amber-200/50">
                    {l.time}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
