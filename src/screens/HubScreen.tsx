import React from "react";
import {
  Cpu,
  Palette,
  BrainCircuit,
  FolderKanban,
  Globe2,
  ShieldAlert,
  BookOpen,
  UserCircle2,
  Trophy,
  Sparkles,
  Pause,
  Play,
  ArrowUpRight,
} from "lucide-react";
import {
  FORM_META,
  formatIdentityPrefix,
  getFactionMeta,
  type BeingForm,
  type UserProfile,
} from "../utils/profileStorage";
import { HIDDEN_SECRETS, type ScoreState } from "../utils/scoreEngine";

export type ScreenRoute =
  | "landing"
  | "init"
  | "hub"
  | "host"
  | "studio"
  | "intelligence"
  | "workspace"
  | "eterna"
  | "god-bridge"
  | "profile"
  | "vibe";

interface HubScreenProps {
  profile: UserProfile;
  score: ScoreState;
  cosmosPaused: boolean;
  onUpdateForm: (form: BeingForm) => void;
  onNavigate: (route: ScreenRoute) => void;
  onOpenScoreModal: () => void;
  onToggleCosmos: () => void;
  onSpawnMeteor: () => void;
}

const MODULES: Array<{
  route: ScreenRoute;
  title: string;
  meta: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    route: "host",
    title: "Хост Этерна",
    meta: "IDE · Sandbox · AES Audio",
    desc: "Агентный чат Gemini 4, файловое дерево, утверждение планов и REPL.",
    icon: Cpu,
  },
  {
    route: "studio",
    title: "SVG & Фото Студия",
    meta: "Nano Banana 3 · Слои",
    desc: "Редактируемые SVG-слои (<g> / <text>) и генерация изображений 1K–4K.",
    icon: Palette,
  },
  {
    route: "intelligence",
    title: "Когнитивный Хаб",
    meta: "Docs · Decisions · Research",
    desc: "Анализ PDF/DOCX, триаж Decision-1, Deep Research и семантический поиск.",
    icon: BrainCircuit,
  },
  {
    route: "workspace",
    title: "Google Workspace",
    meta: "Drive · Docs · Keep",
    desc: "Подключение Google Диска, чтение Google Документов и заметки Keep.",
    icon: FolderKanban,
  },
  {
    route: "eterna",
    title: "Этерна · Инфинити-Сити",
    meta: "3D Глобус · Сектора",
    desc: "Интерактивная карта мегаполиса, расширение квоты и диагностика ACS.",
    icon: Globe2,
  },
  {
    route: "god-bridge",
    title: "God-Bridge · Страж",
    meta: "Aegis DLP · WAF DSL",
    desc: "Сканер утечек по энтропии Шеннона, компилятор WAF и рой Watchtower.",
    icon: ShieldAlert,
  },
  {
    route: "vibe",
    title: "Vibe Architect",
    meta: "Паттерны · Архитектор",
    desc: "Каталог архитектурных паттернов, сниппеты и шифр Кодекса.",
    icon: BookOpen,
  },
  {
    route: "profile",
    title: "Досье Гражданина",
    meta: "MK-1/2/3 · Профиль",
    desc: "Управление формами бытия, цифровым двойником и репутацией.",
    icon: UserCircle2,
  },
];

export const HubScreen: React.FC<HubScreenProps> = ({
  profile,
  score,
  cosmosPaused,
  onUpdateForm,
  onNavigate,
  onOpenScoreModal,
  onToggleCosmos,
  onSpawnMeteor,
}) => {
  const factionMeta = getFactionMeta(profile.faction);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-500/40 bg-amber-500/10 font-heading text-xl font-bold text-amber-700 dark:text-amber-300">
                {profile.avatarDataUrl ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt={profile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profile.username.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-amber-200/70">
                  <span>{factionMeta.icon} {factionMeta.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{profile.agentCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{profile.generation}</span>
                </div>
                <h1 className="font-heading mt-1 text-xl font-bold text-stone-900 sm:text-2xl dark:text-white">
                  {formatIdentityPrefix(profile).replace(/:\s*$/, "")}
                </h1>
                <p className="mt-0.5 text-xs text-stone-600 dark:text-amber-100/70">
                  {FORM_META[profile.beingForm].title} — {FORM_META[profile.beingForm].ratio}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(["MK-1", "MK-2", "MK-3"] as BeingForm[]).map((form) => (
                <button
                  key={form}
                  type="button"
                  onClick={() => onUpdateForm(form)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    profile.beingForm === form
                      ? "bg-amber-600 text-white shadow-sm"
                      : "border border-stone-200 bg-stone-50 text-stone-700 hover:border-amber-500/50 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200/80"
                  }`}
                >
                  {form}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4 dark:border-amber-500/15">
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <div>
                <span className="text-stone-500 dark:text-amber-200/60">Участок: </span>
                <span className="font-mono-tabular font-bold text-stone-900 dark:text-white">
                  {profile.realEstateMb} MB
                </span>
              </div>
              <div>
                <span className="text-stone-500 dark:text-amber-200/60">Репутация: </span>
                <span className="font-mono-tabular font-bold text-stone-900 dark:text-white">
                  {profile.reputation}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleCosmos}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:border-amber-500/40 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200"
              >
                {cosmosPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {cosmosPaused ? "Возобновить фон" : "Пауза фона"}
              </button>
              <button
                type="button"
                onClick={onSpawnMeteor}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Метеор
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenScoreModal}
          className="flex flex-col justify-between rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-50 to-orange-50/70 p-5 text-left shadow-sm transition hover:border-amber-500 dark:border-amber-500/35 dark:from-amber-950/35 dark:to-[#0c0705]"
        >
          <div className="flex w-full items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Счёт Прогресса
            </span>
            <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>

          <div className="my-3 font-mono-tabular text-4xl font-bold text-stone-900 dark:text-white">
            {score.total}{" "}
            <span className="text-base font-medium text-amber-700 dark:text-amber-400">
              pts
            </span>
          </div>

          <div className="grid w-full grid-cols-3 gap-2 border-t border-amber-500/20 pt-3 text-xs">
            <div>
              <div className="text-stone-500 dark:text-amber-200/60">Задачи</div>
              <div className="font-mono-tabular font-bold text-stone-900 dark:text-white">
                {score.tasksCompleted}
              </div>
            </div>
            <div>
              <div className="text-stone-500 dark:text-amber-200/60">Выборы</div>
              <div className="font-mono-tabular font-bold text-stone-900 dark:text-white">
                {score.correctChoices}
              </div>
            </div>
            <div>
              <div className="text-stone-500 dark:text-amber-200/60">Секреты</div>
              <div className="font-mono-tabular font-bold text-stone-900 dark:text-white">
                {score.secretsFound.length}/{HIDDEN_SECRETS.length}
              </div>
            </div>
          </div>
        </button>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-base font-bold uppercase tracking-wider text-stone-800 dark:text-amber-100">
            Модули экосистемы Инфинити-Сити
          </h2>
          <span className="text-xs text-stone-500 dark:text-amber-200/60">
            8 интегрированных контуров
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.route}
                type="button"
                onClick={() => onNavigate(mod.route)}
                className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white/90 p-5 text-left shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-amber-500/60 dark:border-amber-500/20 dark:bg-[#0c0705]/90 dark:hover:border-amber-400/60"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-stone-400 transition group-hover:text-amber-600 dark:text-amber-200/40 dark:group-hover:text-amber-400" />
                  </div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    {mod.meta}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-amber-100/70">
                    {mod.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
