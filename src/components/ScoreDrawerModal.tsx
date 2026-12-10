import React from "react";
import { X, Trophy, CheckCircle2, Compass, KeyRound, RotateCcw } from "lucide-react";
import { HIDDEN_SECRETS, type ScoreState } from "../utils/scoreEngine";

interface ScoreDrawerModalProps {
  open: boolean;
  score: ScoreState;
  onClose: () => void;
  onResetScore: () => void;
}

export const ScoreDrawerModal: React.FC<ScoreDrawerModalProps> = ({
  open,
  score,
  onClose,
  onResetScore,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Журнал очков и секретов"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-2xl dark:border-amber-500/30 dark:bg-[#0d0806]">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-amber-500/20">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div>
              <h2 className="font-heading text-base font-bold tracking-wider text-stone-900 dark:text-amber-100">
                Реестр Прогресса · Инфинити
              </h2>
              <p className="text-xs text-stone-500 dark:text-amber-200/60">
                Задачи, калиброванные решения и скрытые секреты экосистемы
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetScore}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100 dark:border-amber-500/20 dark:text-amber-200/70 dark:hover:bg-white/5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить (0)
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть журнал очков"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 dark:border-amber-500/20 dark:text-amber-200/70 dark:hover:bg-amber-500/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-950/25">
              <div className="text-[11px] font-medium uppercase tracking-wider text-stone-600 dark:text-amber-200/70">
                Всего очков
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-amber-700 dark:text-amber-400">
                {score.total}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-white/10 dark:bg-white/5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500 dark:text-amber-200/60">
                Задачи
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-white">
                {score.tasksCompleted}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-white/10 dark:bg-white/5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500 dark:text-amber-200/60">
                Верные выборы
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-white">
                {score.correctChoices}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-white/10 dark:bg-white/5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500 dark:text-amber-200/60">
                Секреты
              </div>
              <div className="mt-1 font-mono-tabular text-2xl font-bold text-stone-900 dark:text-white">
                {score.secretsFound.length} / {HIDDEN_SECRETS.length}
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-amber-200/80">
              <KeyRound className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Скрытые секреты вселенной
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {HIDDEN_SECRETS.map((secret) => {
                const found = score.secretsFound.includes(secret.id);
                return (
                  <div
                    key={secret.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      found
                        ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-500/35 dark:bg-emerald-950/20"
                        : "border-stone-200 bg-stone-50/80 dark:border-white/10 dark:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-900 dark:text-amber-100">
                        {found ? secret.title : "Нераскрытый сигнал"}
                      </span>
                      <span className="font-mono-tabular text-xs font-bold text-amber-700 dark:text-amber-400">
                        +{secret.points}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-600 dark:text-amber-200/65">
                      {secret.location} · {secret.hint}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700 dark:text-amber-200/80">
              <Compass className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Лента начислений
            </h3>
            {score.history.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500 dark:border-white/15 dark:text-amber-200/50">
                Очки ещё не начислены. Выполняйте задачи в Хосте, Студии или Интеллект-хабе, принимайте верные решения и ищите секреты.
              </div>
            ) : (
              <div className="space-y-1.5">
                {score.history.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span className="truncate text-stone-800 dark:text-amber-100">
                        {ev.label}
                      </span>
                    </div>
                    <span className="ml-2 shrink-0 font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                      +{ev.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
