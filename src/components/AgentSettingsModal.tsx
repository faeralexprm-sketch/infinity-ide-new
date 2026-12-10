import React, { useState, useEffect } from "react";
import { X, Volume2, Sparkles, Check } from "lucide-react";
import type { AgentConfig } from "../utils/useEternaBackend";
import { speak } from "../utils/tts";

interface AgentSettingsModalProps {
  open: boolean;
  agent: AgentConfig;
  onSave: (next: AgentConfig) => void;
  onClose: () => void;
}

const VOICES = ["Kore", "Zephyr", "Aoede", "Charon", "Fenrir"];

export const AgentSettingsModal: React.FC<AgentSettingsModalProps> = ({
  open,
  agent,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<AgentConfig>(agent);

  useEffect(() => {
    setDraft(agent);
  }, [agent, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      name: draft.name.trim() || "Этерна",
      systemPrompt: draft.systemPrompt.trim() || agent.systemPrompt,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Настройки автономного агента"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-stone-300 bg-white p-6 shadow-2xl dark:border-amber-500/30 dark:bg-[#0d0806]"
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h2 className="font-heading text-lg font-bold tracking-wider text-stone-900 dark:text-amber-100">
              Параметры ИИ-Агента
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки агента"
            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 dark:border-amber-500/20 dark:text-amber-200/70 dark:hover:bg-amber-500/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="agent-name-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/80"
            >
              Имя агента
            </label>
            <input
              id="agent-name-input"
              type="text"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="agent-gender-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/80"
              >
                Профиль голоса
              </label>
              <select
                id="agent-gender-select"
                value={draft.gender}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    gender: e.target.value as AgentConfig["gender"],
                  })
                }
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
              >
                <option value="female">Женский (Kore)</option>
                <option value="male">Мужской (Charon)</option>
                <option value="neutral">Нейтральный</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="agent-voice-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/80"
              >
                Синтез речи (TTS)
              </label>
              <div className="flex gap-1.5">
                <select
                  id="agent-voice-select"
                  value={draft.voice}
                  onChange={(e) => setDraft({ ...draft, voice: e.target.value })}
                  className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
                >
                  {VOICES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    speak(
                      `Приветствую, я ${draft.name}. Канал связи Инфинити-Сити стабилен.`,
                      { voice: draft.voice, gender: draft.gender },
                    )
                  }
                  aria-label="Прослушать голос"
                  className="rounded-xl border border-stone-300 bg-stone-100 px-3 text-stone-700 hover:bg-stone-200 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="agent-prompt-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/80"
            >
              Системная директива
            </label>
            <textarea
              id="agent-prompt-input"
              rows={4}
              value={draft.systemPrompt}
              onChange={(e) =>
                setDraft({ ...draft, systemPrompt: e.target.value })
              }
              className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs leading-relaxed text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-amber-50"
            />
            <p className="mt-1.5 text-[11px] text-stone-500 dark:text-amber-200/55">
              Ключи Gemini управляются исключительно на сервере через Settings &gt; Secrets.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-amber-500/20 dark:text-amber-200/80 dark:hover:bg-white/5"
          >
            Отмена
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-2 text-xs font-semibold text-white shadow-md hover:brightness-110"
          >
            <Check className="h-3.5 w-3.5" />
            Применить
          </button>
        </div>
      </form>
    </div>
  );
};
