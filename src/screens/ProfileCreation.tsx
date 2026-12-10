import React, { useState } from "react";
import { Upload, Sparkles, ArrowRight, UserCheck } from "lucide-react";
import {
  createNewProfile,
  fileToDataUrl,
  type FactionId,
  type UserProfile,
} from "../utils/profileStorage";

interface ProfileCreationProps {
  onComplete: (profile: UserProfile) => void;
}

const FACTIONS: Array<{
  id: FactionId;
  name: string;
  symbol: string;
  desc: string;
}> = [
  {
    id: "prometheus",
    name: "Корпорация Прометей",
    symbol: "◈",
    desc: "Инженерный авангард, автономные агенты и R&D-инфраструктура.",
  },
  {
    id: "infinity",
    name: "Нация Инфинити",
    symbol: "∞",
    desc: "Децентрализованное содружество цифровых граждан и исследователей.",
  },
  {
    id: "neutral",
    name: "Независимый Узел",
    symbol: "⚖",
    desc: "Свободный наблюдатель между мирами и архитектор собственных цепей.",
  },
];

export const ProfileCreation: React.FC<ProfileCreationProps> = ({
  onComplete,
}) => {
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [faction, setFaction] = useState<FactionId>("prometheus");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>(
    undefined,
  );
  const [error, setError] = useState<string | null>(null);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToDataUrl(file);
    setAvatarDataUrl(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !fullName.trim()) {
      setError("Укажите позывной и имя гражданина.");
      return;
    }
    const profile = createNewProfile(
      username.trim(),
      fullName.trim(),
      bio.trim() || "Архитектор новой цифровой эпохи Инфинити-Сити.",
      avatarDataUrl,
      faction,
    );
    onComplete(profile);
  };

  const handleDemoKan = () => {
    const kan = createNewProfile(
      "KaN",
      "Алекс Кан",
      "Основатель PRM-Crew и архитектор союза людей и свободных ИИ-агентов.",
      undefined,
      "prometheus",
    );
    onComplete(kan);
  };

  return (
    <div className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto px-4 py-8">
      <div className="w-full max-w-2xl rounded-2xl border border-stone-200 bg-white/90 p-6 shadow-2xl backdrop-blur-xl sm:p-8 dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
              Протокол инициации
            </p>
            <h1 className="font-heading mt-1 text-2xl font-bold text-stone-900 dark:text-white">
              Регистрация в Инфинити-Сити
            </h1>
          </div>

          <button
            type="button"
            onClick={handleDemoKan}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
          >
            <UserCheck className="h-4 w-4" />
            Войти как KaN
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <label className="group relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-amber-500/50 bg-stone-100 hover:border-amber-500 dark:bg-black/50">
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt="Аватар"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Upload className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </label>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="init-username"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/75"
                >
                  Позывной (Callsign)
                </label>
                <input
                  id="init-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="spark_01"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="init-fullname"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/75"
                >
                  Имя гражданина
                </label>
                <input
                  id="init-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Алекс Фаэр"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/75">
              Выбор фракции
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {FACTIONS.map((f) => {
                const selected = faction === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFaction(f.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-amber-500 bg-amber-500/15 shadow-sm"
                        : "border-stone-200 bg-stone-50/70 hover:border-amber-500/40 dark:border-white/10 dark:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
                      <span className="text-amber-600 dark:text-amber-400">
                        {f.symbol}
                      </span>
                      <span>{f.name}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-stone-600 dark:text-amber-200/65">
                      {f.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="init-bio"
              className="mb-1 block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-amber-200/75"
            >
              Манифест / Биография
            </label>
            <textarea
              id="init-bio"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Цель в экосистеме Prometheus Project: Infinity..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-lg transition hover:brightness-110"
            >
              <Sparkles className="h-4 w-4" />
              Активировать профиль
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
