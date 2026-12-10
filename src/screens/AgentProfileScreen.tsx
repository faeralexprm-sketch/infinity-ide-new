import React, { useState } from "react";
import { UserCircle2, Shield, Cpu, Trophy, Trash2 } from "lucide-react";
import {
  FORM_META,
  getFactionMeta,
  type BeingForm,
  type UserProfile,
} from "../utils/profileStorage";
import type { ScoreState } from "../utils/scoreEngine";

interface AgentProfileScreenProps {
  profile: UserProfile;
  score: ScoreState;
  onUpdateProfile: (next: UserProfile) => void;
  onResetProfile: () => void;
}

const SKILLS = [
  { name: "Агентная оркестрация", level: 88 },
  { name: "Криптография Sentinel-X", level: 76 },
  { name: "Векторный дизайн SVG", level: 82 },
  { name: "Мультимодальный поиск", level: 74 },
];

const INVENTORY = [
  { name: "Цифровой паспорт Gen-0", slot: "ID-SLOT-01" },
  { name: "Ключ доступа PRM-Crew", slot: "AUTH-02" },
  { name: "Модуль AES-GCM 256", slot: "CRYPTO-03" },
  { name: "Эмблема Инфинити-Сити", slot: "CREST-04" },
];

export const AgentProfileScreen: React.FC<AgentProfileScreenProps> = ({
  profile,
  score,
  onUpdateProfile,
  onResetProfile,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const factionMeta = getFactionMeta(profile.faction);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-6 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-amber-500/40 bg-amber-500/10 font-heading text-2xl font-bold text-amber-700 dark:text-amber-300">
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
              <span>·</span>
              <span className="font-mono-tabular">{profile.agentCode}</span>
            </div>
            <h1 className="font-heading mt-1 text-2xl font-bold text-stone-900 dark:text-white">
              {profile.fullName} ({profile.username})
            </h1>
            <p className="mt-1 text-xs text-stone-600 dark:text-amber-100/70">
              {profile.bio}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-right">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              Счёт
            </div>
            <div className="font-mono-tabular text-xl font-bold text-stone-900 dark:text-white">
              {score.total} pts
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
            <UserCircle2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Формы Бытия (MK-1 / MK-2 / MK-3)
          </h2>

          <div className="space-y-2.5">
            {(["MK-1", "MK-2", "MK-3"] as BeingForm[]).map((form) => {
              const meta = FORM_META[form];
              const active = profile.beingForm === form;
              return (
                <button
                  key={form}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, beingForm: form })}
                  className={`w-full rounded-xl border p-3.5 text-left transition ${
                    active
                      ? "border-amber-500 bg-amber-500/15"
                      : "border-stone-200 bg-stone-50 hover:border-amber-500/40 dark:border-white/10 dark:bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-stone-900 dark:text-white">
                    <span>{form} · {meta.title}</span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {meta.ratio}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-stone-600 dark:text-amber-200/65">
                    {meta.desc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-white/10 dark:bg-white/5">
            <div>
              <div className="text-xs font-bold text-stone-900 dark:text-white">
                Цифровой двойник (Digital Twin)
              </div>
              <div className="text-[11px] text-stone-500 dark:text-amber-200/60">
                Автономная проекция в кластере Инфинити-Сити
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile({
                  ...profile,
                  digitalTwinActive: !profile.digitalTwinActive,
                })
              }
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                profile.digitalTwinActive
                  ? "bg-emerald-600 text-white"
                  : "border border-stone-300 bg-white text-stone-700 dark:border-amber-500/30 dark:bg-black/50 dark:text-amber-200"
              }`}
            >
              {profile.digitalTwinActive ? "Активен" : "Выключен"}
            </button>
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <Cpu className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Матрица компетенций
            </h2>
            <div className="space-y-3">
              {SKILLS.map((sk) => (
                <div key={sk.name}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-stone-700 dark:text-amber-100">
                      {sk.name}
                    </span>
                    <span className="font-mono-tabular font-bold text-amber-700 dark:text-amber-400">
                      {sk.level}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-600 to-orange-500"
                      style={{ width: `${sk.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Слоты артефактов
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {INVENTORY.map((item) => (
                <div
                  key={item.slot}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-xs dark:border-white/10 dark:bg-white/5"
                >
                  <div className="font-mono-tabular text-[10px] text-amber-700 dark:text-amber-400">
                    {item.slot}
                  </div>
                  <div className="mt-0.5 font-semibold text-stone-800 dark:text-amber-100">
                    {item.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-stone-200 pt-4 dark:border-white/10">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-500 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Сбросить профиль и начать заново
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 bg-red-50 p-3 dark:border-red-500/35 dark:bg-red-950/30">
                <span className="text-xs font-medium text-red-800 dark:text-red-200">
                  Подтвердить удаление профиля?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700 dark:border-white/20 dark:bg-black/40 dark:text-white"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={onResetProfile}
                    className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
