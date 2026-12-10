import React, { useState, useRef, useEffect } from "react";
import { Play, Terminal, Trash2, ShieldCheck } from "lucide-react";

interface ExecutionSandboxProps {
  onRunSuccess?: (language: "javascript" | "python") => void;
}

const DEFAULT_JS = `const nodes = ["Infiniti-Core", "Cryo-ACS", "Sentinel-X"];
const energy = nodes.map((n, i) => ({ node: n, mw: (i + 1) * 140 }));
console.log("Активные узлы:", JSON.stringify(energy));
const total = energy.reduce((sum, x) => sum + x.mw, 0);
console.log("Суммарная мощность:", total, "MW");`;

const DEFAULT_PY = `name = "Prometheus Infinity"
sector = "ACS Cryo-Outpost"
power = 420 + 80
print("Система:", name)
print("Сектор:", sector)
print("Реактор:", power)`;

export const ExecutionSandbox: React.FC<ExecutionSandboxProps> = ({
  onRunSuccess,
}) => {
  const [lang, setLang] = useState<"javascript" | "python">("javascript");
  const [code, setCode] = useState(DEFAULT_JS);
  const [logs, setLogs] = useState<string[]>([
    "[SANDBOX] Изолированная среда исполнения готова.",
  ]);
  const [running, setRunning] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (!event.data || event.data.source !== "eterna-sandbox") return;
      if (event.data.type === "log") {
        setLogs((prev) => [...prev, String(event.data.payload)]);
      } else if (event.data.type === "error") {
        setLogs((prev) => [...prev, `[ERROR] ${String(event.data.payload)}`]);
      } else if (event.data.type === "done") {
        setRunning(false);
        onRunSuccess?.("javascript");
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onRunSuccess]);

  const switchLang = (next: "javascript" | "python") => {
    setLang(next);
    setCode(next === "javascript" ? DEFAULT_JS : DEFAULT_PY);
  };

  const runPythonSubset = (source: string) => {
    const vars: Record<string, string | number> = {};
    const out: string[] = [];
    const lines = source.split(/\r?\n/);

    const evalExpr = (expr: string): string | number => {
      const trimmed = expr.trim();
      if (
        (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ) {
        return trimmed.slice(1, -1);
      }
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
      if (trimmed in vars) return vars[trimmed];

      const addMatch = /^(.+?)\s*\+\s*(.+)$/.exec(trimmed);
      if (addMatch) {
        const left = evalExpr(addMatch[1]);
        const right = evalExpr(addMatch[2]);
        if (typeof left === "number" && typeof right === "number") {
          return left + right;
        }
        return `${left}${right}`;
      }
      return trimmed;
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;

      const assign = /^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/.exec(line);
      if (assign) {
        vars[assign[1]] = evalExpr(assign[2]);
        continue;
      }

      const printMatch = /^print\((.*)\)$/.exec(line);
      if (printMatch) {
        const args = printMatch[1].split(",").map((a) => String(evalExpr(a)));
        out.push(args.join(" "));
        continue;
      }

      out.push(`[AST-WARN] Неподдерживаемая инструкция: ${line}`);
    }

    setLogs((prev) => [
      ...prev,
      ...out,
      "[PYTHON-SUBSET] Исполнение завершено без сетевого доступа.",
    ]);
    onRunSuccess?.("python");
  };

  const handleRun = () => {
    setLogs(["[SANDBOX] Запуск изолированного процесса..."]);
    if (lang === "python") {
      runPythonSubset(code);
      return;
    }

    setRunning(true);
    const escapedCode = JSON.stringify(code);
    const runnerHtml = `<!doctype html>
<html>
  <body>
    <script>
      (function() {
        const post = (type, payload) => {
          parent.postMessage({ source: "eterna-sandbox", type, payload }, "*");
        };
        const fmt = (args) => args.map((a) => typeof a === "object" ? JSON.stringify(a) : String(a)).join(" ");
        console.log = (...a) => post("log", fmt(a));
        console.warn = (...a) => post("log", "[WARN] " + fmt(a));
        console.error = (...a) => post("error", fmt(a));
        try {
          const fn = new Function(${escapedCode});
          fn();
        } catch (err) {
          post("error", err && err.message ? err.message : String(err));
        } finally {
          post("done", true);
        }
      })();
    </script>
  </body>
</html>`;

    if (iframeRef.current) {
      iframeRef.current.srcdoc = runnerHtml;
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-sm dark:border-amber-500/20 dark:bg-[#0c0705]/90">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-800 dark:text-amber-100">
            Execution Sandbox REPL
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Изоляция active
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 dark:border-amber-500/20 dark:bg-black/50">
            <button
              type="button"
              onClick={() => switchLang("javascript")}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                lang === "javascript"
                  ? "bg-amber-600 text-white"
                  : "text-stone-600 dark:text-amber-200/70"
              }`}
            >
              JavaScript
            </button>
            <button
              type="button"
              onClick={() => switchLang("python")}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold ${
                lang === "python"
                  ? "bg-amber-600 text-white"
                  : "text-stone-600 dark:text-amber-200/70"
              }`}
            >
              Python AST
            </button>
          </div>

          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            Выполнить (+25 pts)
          </button>
        </div>
      </div>

      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={6}
        spellCheck={false}
        aria-label="Код для песочницы"
        className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono-tabular text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/60 dark:text-amber-100"
      />

      <div className="rounded-xl border border-stone-200 bg-stone-950 p-3 font-mono-tabular text-xs text-amber-200 dark:border-amber-500/20">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-amber-400/80">
          <span>STDOUT / Консоль песочницы</span>
          <button
            type="button"
            onClick={() => setLogs([])}
            className="inline-flex items-center gap-1 text-stone-400 hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            Очистить
          </button>
        </div>
        <div className="max-h-36 space-y-1 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="text-stone-500">Вывод пуст.</div>
          ) : (
            logs.map((line, idx) => (
              <div key={idx} className="break-words">
                {line}
              </div>
            ))
          )}
        </div>
      </div>

      <iframe
        ref={iframeRef}
        title="JavaScript Sandbox Frame"
        sandbox="allow-scripts"
        className="hidden"
      />
    </div>
  );
};
