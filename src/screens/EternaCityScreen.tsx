import React, { useEffect, useRef, useState } from "react";
import { Globe2, HardDrive, Sparkles, Radio, CheckCircle2 } from "lucide-react";
import type { UserProfile } from "../utils/profileStorage";

interface EternaCityScreenProps {
  profile: UserProfile;
  onUpgradeEstate: () => void;
  secretFound: boolean;
  onDiscoverSecret: (secretId: string) => void;
}

interface District {
  id: string;
  name: string;
  sector: string;
  status: string;
  load: string;
  desc: string;
}

const DISTRICTS: District[] = [
  {
    id: "infiniti-core",
    name: "Ядро Инфинити",
    sector: "Сектор 00 · Цитадель",
    status: "Номинал 99.8%",
    load: "412 TB/s",
    desc: "Центральный кластер маршрутизации нации и реестр цифровых паспортов Gen-0.",
  },
  {
    id: "cryo-acs",
    name: "Крио-Сектор ACS",
    sector: "Сектор 04 · Аванпост",
    status: "Крио-контур активен",
    load: "184 TB/s",
    desc: "Глубокое охлаждение квантовых сцеплений и резервные шлюзы памяти.",
  },
  {
    id: "sentinel-spire",
    name: "Шпиль Sentinel-X",
    sector: "Сектор 07 · Периметр",
    status: "Щит активен",
    load: "308 TB/s",
    desc: "Эшелонированная фильтрация трафика God-Bridge и аудит DLP.",
  },
  {
    id: "solar-atelier",
    name: "Солярное Ателье",
    sector: "Сектор 11 · Креатив",
    status: "Рендеринг активен",
    load: "256 TB/s",
    desc: "Мультимодальная фабрика векторных эмблем и концепт-артов.",
  },
];

export const EternaCityScreen: React.FC<EternaCityScreenProps> = ({
  profile,
  onUpgradeEstate,
  secretFound,
  onDiscoverSecret,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>("cryo-acs");
  const [diagMessage, setDiagMessage] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let angle = 0;
    let raf = 0;

    const nodes = [
      { lat: 0.4, lon: 0.5, label: "CORE" },
      { lat: -0.5, lon: 2.1, label: "ACS" },
      { lat: 0.7, lon: 3.8, label: "AEGIS" },
      { lat: -0.2, lon: 5.0, label: "STUDIO" },
    ];

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.36;

      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(245, 158, 11, 0.25)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = -2; i <= 2; i++) {
        const yOff = (i / 3) * r;
        const rx = Math.sqrt(Math.max(0, r * r - yOff * yOff));
        ctx.beginPath();
        ctx.ellipse(cx, cy + yOff, rx, rx * 0.25, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.16)";
        ctx.stroke();
      }

      for (let j = 0; j < 4; j++) {
        const rot = angle + (j * Math.PI) / 4;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.abs(Math.cos(rot)) * r, r, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(234, 88, 12, 0.16)";
        ctx.stroke();
      }

      nodes.forEach((n) => {
        const lon = n.lon + angle;
        const x3 = Math.cos(n.lat) * Math.sin(lon);
        const y3 = Math.sin(n.lat);
        const z3 = Math.cos(n.lat) * Math.cos(lon);
        if (z3 > -0.15) {
          const sx = cx + x3 * r;
          const sy = cy - y3 * r;
          ctx.fillStyle = z3 > 0 ? "#ffcf06" : "rgba(255,140,0,0.45)";
          ctx.beginPath();
          ctx.arc(sx, sy, z3 > 0 ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#f59e0b";
          ctx.font = "600 10px JetBrains Mono, monospace";
          ctx.fillText(n.label, sx + 7, sy + 3);
        }
      });

      angle += 0.006;
      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const activeDistrict =
    DISTRICTS.find((d) => d.id === selectedId) ?? DISTRICTS[0];

  const handleCryoDiagnostic = () => {
    onDiscoverSecret("secret-cryo-coordinates");
    setDiagMessage(
      "Телеметрия ACS: Координаты 47.204°N · 12.881°E подтверждены. Узел разблокирован (+75 pts).",
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Globe2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              Этерна · Мегаполис Инфинити-Сити
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              Участки памяти, орбитальная проекция секторов и квантовые аванпосты
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2 dark:border-amber-500/20 dark:bg-black/40">
            <div className="text-[10px] uppercase tracking-wider text-stone-500 dark:text-amber-200/60">
              Квота участка
            </div>
            <div className="font-mono-tabular text-base font-bold text-stone-900 dark:text-white">
              {profile.realEstateMb} MB
            </div>
          </div>

          <button
            type="button"
            onClick={onUpgradeEstate}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-110"
          >
            <HardDrive className="h-4 w-4" />
            Расширить +256 MB (+15 pts)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2 flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <canvas
            ref={canvasRef}
            width={320}
            height={320}
            aria-label="3D голограмма глобуса Инфинити-Сити"
            className="h-64 w-64 sm:h-72 sm:w-72"
          />
          <p className="mt-2 text-center font-mono-tabular text-[11px] uppercase tracking-widest text-stone-500 dark:text-amber-200/60">
            ORBITAL TELEMETRY · 4 ACTIVE CLUSTERS
          </p>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DISTRICTS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selectedId === d.id
                    ? "border-amber-500 bg-amber-500/15"
                    : "border-stone-200 bg-white/90 hover:border-amber-500/40 dark:border-amber-500/20 dark:bg-[#0c0705]/90"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <span>{d.sector}</span>
                  <span className="font-mono-tabular">{d.load}</span>
                </div>
                <div className="mt-1 text-sm font-bold text-stone-900 dark:text-white">
                  {d.name}
                </div>
                <div className="mt-0.5 text-[11px] text-stone-500 dark:text-amber-200/65">
                  {d.status}
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold text-stone-900 dark:text-white">
                {activeDistrict.name}
              </h2>
              <span className="font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-400">
                {activeDistrict.sector}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-amber-100/75">
              {activeDistrict.desc}
            </p>

            {activeDistrict.id === "cryo-acs" && (
              <div className="mt-4 border-t border-stone-200 pt-4 dark:border-amber-500/20">
                <button
                  type="button"
                  onClick={handleCryoDiagnostic}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/45 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-500/25 dark:text-amber-300"
                >
                  {secretFound ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <Radio className="h-4 w-4" />
                  )}
                  Запустить скрытую диагностику Крио-Сектора ACS
                </button>
                {(diagMessage || secretFound) && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    {diagMessage ||
                      "Секрет Крио-Сектора ACS уже подтверждён (+75 pts)."}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
