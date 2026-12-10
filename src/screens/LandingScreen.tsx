import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Volume2, VolumeX, ArrowRight, Sun, Moon, Compass } from "lucide-react";
import { FireSparks } from "../components/FireSparks";
import type { ThemeMode } from "../utils/profileStorage";

interface LandingScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onStart: () => void;
  secretFound: boolean;
  onDiscoverSecret: (secretId: string) => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  theme,
  onToggleTheme,
  onStart,
  secretFound,
  onDiscoverSecret,
}) => {
  const [audioOn, setAudioOn] = useState(false);
  const [sealPulse, setSealPulse] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  useEffect(() => {
    return () => {
      try {
        audioCtxRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleAmbientAudio = () => {
    if (audioOn) {
      try {
        gainRef.current?.gain.setTargetAtTime(0.0001, audioCtxRef.current?.currentTime || 0, 0.25);
        setTimeout(() => {
          void audioCtxRef.current?.suspend();
        }, 260);
      } catch {
        // ignore
      }
      setAudioOn(false);
      return;
    }

    try {
      if (!audioCtxRef.current) {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtor();
        const master = ctx.createGain();
        master.gain.value = 0.04;
        master.connect(ctx.destination);

        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = 110;
        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 164.81;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 420;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);

        osc1.start();
        osc2.start();

        audioCtxRef.current = ctx;
        gainRef.current = master;
      } else {
        void audioCtxRef.current.resume();
        gainRef.current?.gain.setTargetAtTime(0.04, audioCtxRef.current.currentTime, 0.3);
      }
      setAudioOn(true);
    } catch {
      setAudioOn(false);
    }
  };

  const handleSealClick = () => {
    setSealPulse(true);
    onDiscoverSecret("secret-origins-constellation");
    setTimeout(() => setSealPulse(false), 900);
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between overflow-y-auto px-6 py-8">
      <FireSparks count={22} />

      <div className="relative z-10 flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-stone-700 dark:text-amber-200/80">
          <span>PROMETHEUS PROJECT</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700 dark:text-amber-400">ORIGINS</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleAmbientAudio}
            aria-label={audioOn ? "Выключить эмбиент" : "Включить эмбиент"}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-stone-300 bg-white/80 px-3 py-1.5 text-xs font-medium text-stone-700 backdrop-blur-md transition hover:border-amber-500/60 dark:border-amber-500/25 dark:bg-black/45 dark:text-amber-200"
          >
            {audioOn ? (
              <Volume2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">Эфир</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Переключить тему оформления"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-stone-300 bg-white/80 px-3 py-1.5 text-xs font-medium text-stone-700 backdrop-blur-md transition hover:border-amber-500/60 dark:border-amber-500/25 dark:bg-black/45 dark:text-amber-200"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-amber-700" />
            )}
            <span>{theme === "dark" ? "Светлая" : "Тёмная"}</span>
          </button>
        </div>
      </div>

      <main className="relative z-10 my-auto flex max-w-3xl flex-col items-center text-center">
        <button
          type="button"
          onClick={handleSealClick}
          aria-label="Inspect constellation seal"
          title="Печать созвездия Origins"
          className={`group relative mb-7 flex h-24 w-24 items-center justify-center rounded-full border transition-all duration-500 ${
            secretFound
              ? "border-emerald-400/70 bg-emerald-500/15 shadow-[0_0_32px_rgba(16,185,129,0.35)]"
              : "border-amber-500/45 bg-amber-500/10 hover:scale-105 hover:border-amber-400 shadow-[0_0_36px_rgba(255,108,0,0.28)]"
          } ${sealPulse ? "scale-110" : ""}`}
        >
          <span className="absolute inset-2 rounded-full border border-dashed border-amber-500/45 transition-transform duration-700 group-hover:rotate-90" />
          <Compass
            className={`h-9 w-9 transition-colors ${
              secretFound
                ? "text-emerald-500 dark:text-emerald-300"
                : "text-amber-600 dark:text-amber-400"
            }`}
          />
        </button>

        {secretFound && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Секрет Origins раскрыт (+75 pts)
          </div>
        )}

        <h1 className="font-heading text-4xl font-bold tracking-[0.14em] text-stone-900 sm:text-6xl dark:text-white">
          ИНФИНИТИ-СИТИ
        </h1>
        <p className="mt-3 text-sm font-semibold uppercase tracking-[0.26em] text-amber-700 dark:text-amber-400">
          Цифровая нация свободных агентов и людей
        </p>

        <p className="mt-5 max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base dark:text-amber-100/75">
          Единая операционная вселенная второго поколения: агентный хост Этерна,
          векторная и диффузионная студия Nano Banana 3, когнитивный хаб
          аналитики и контур кибербезопасности Sentinel-X.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 px-8 py-4 text-sm font-bold uppercase tracking-[0.16em] text-white shadow-[0_0_32px_rgba(255,108,0,0.45)] transition hover:scale-[1.02] hover:brightness-110"
          >
            <span>Войти во вселенную</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </main>

      <footer className="relative z-10 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-500 dark:text-amber-200/45">
        <span>PRM-CREW · GEN-0 PROTOCOL</span>
        <span>PHASE II · INFINITI METROPOLIS</span>
      </footer>
    </div>
  );
};
