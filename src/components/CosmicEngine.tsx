import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { ThemeMode } from "../utils/profileStorage";

export type CosmicMode = "landing" | "main";

export interface CosmicTelemetry {
  fps: number;
  quality: "low" | "medium" | "high";
  running: boolean;
  mode: CosmicMode;
}

export interface CosmicEngineHandle {
  spawnMeteor: (force?: boolean) => void;
  togglePause: () => boolean;
}

interface CosmicEngineProps {
  mode: CosmicMode;
  theme: ThemeMode;
  onTelemetry?: (t: CosmicTelemetry) => void;
}

const MODE_PRESETS = {
  landing: {
    parallaxScale: 1.0,
    speedScale: 1.0,
    meteorSpawnChance: 0.65,
    densityScale: 1.0,
  },
  main: {
    parallaxScale: 0.45,
    speedScale: 0.68,
    meteorSpawnChance: 0.3,
    densityScale: 0.7,
  },
};

const DARK_COLORS = ["#ffffff", "#fff6e8", "#dfa640", "#ff8c00", "#cd7f32"];
const LIGHT_COLORS = ["#b45309", "#d97706", "#c2410c", "#78350f", "#9a3412"];

const LAYERS = [
  { speed: 0.03, radius: 0.55, glow: 0 },
  { speed: 0.08, radius: 0.95, glow: 0 },
  { speed: 0.24, radius: 1.45, glow: 3 },
  { speed: 0.58, radius: 2.1, glow: 7 },
  { speed: 1.35, radius: 3.1, glow: 14 },
];

interface Star {
  x: number;
  y: number;
  layerIndex: number;
  speed: number;
  colorIndex: number;
  twinkler: boolean;
  twinkleSpeed: number;
  phase: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dx: number;
  dy: number;
  life: number;
  decay: number;
}

export const CosmicEngine = forwardRef<CosmicEngineHandle, CosmicEngineProps>(
  ({ mode, theme, onTelemetry }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const modeRef = useRef<CosmicMode>(mode);
    const themeRef = useRef<ThemeMode>(theme);
    const telemetryCbRef = useRef(onTelemetry);
    telemetryCbRef.current = onTelemetry;

    const controllerRef = useRef<{
      spawnMeteor: (force?: boolean) => void;
      togglePause: () => boolean;
      refreshScene: () => void;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      spawnMeteor: (force = true) => controllerRef.current?.spawnMeteor(force),
      togglePause: () => controllerRef.current?.togglePause() ?? false,
    }));

    useEffect(() => {
      modeRef.current = mode;
      controllerRef.current?.refreshScene();
    }, [mode]);

    useEffect(() => {
      themeRef.current = theme;
      controllerRef.current?.refreshScene();
    }, [theme]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return;

      const bgCanvas = document.createElement("canvas");
      const bgCtx = bgCanvas.getContext("2d", { alpha: false });
      if (!bgCtx) return;

      const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const coarseQuery = window.matchMedia("(pointer: coarse)");

      let width = 1;
      let height = 1;
      let dpr = 1;
      let stars: Star[] = [];
      let meteors: Meteor[] = [];
      let running = false;
      let manualPause = false;
      let rafId: number | null = null;
      let lastTimestamp = 0;
      let meteorTimer = 0;
      let nextMeteorDelay = 2000;
      let fps = 60;
      let fpsAcc = 0;
      let fpsFrames = 0;
      let telemetryTimer = 0;
      let reducedMotion = reducedQuery.matches;
      let isMobile = coarseQuery.matches;

      const detectQuality = (): "low" | "medium" | "high" => {
        const nav = navigator as Navigator & { deviceMemory?: number };
        const mem = nav.deviceMemory || 4;
        const cores = nav.hardwareConcurrency || 4;
        if (mem <= 2 || cores <= 2) return "low";
        if (mem <= 4 || cores <= 4) return "medium";
        return "high";
      };

      let quality: "low" | "medium" | "high" = detectQuality();

      const pointer = {
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        touchStartX: 0,
        touchStartY: 0,
      };

      const buildSprites = (palette: string[]) =>
        LAYERS.map((layer) =>
          palette.map((color) => {
            const size = Math.max(8, Math.ceil(layer.radius * 2 + layer.glow * 4 + 4));
            const c = document.createElement("canvas");
            c.width = size;
            c.height = size;
            const sctx = c.getContext("2d");
            const center = size / 2;
            if (sctx) {
              if (layer.glow > 0 && themeRef.current === "dark") {
                sctx.shadowBlur = layer.glow;
                sctx.shadowColor = color;
              }
              sctx.fillStyle = color;
              sctx.beginPath();
              sctx.arc(center, center, layer.radius, 0, Math.PI * 2);
              sctx.fill();
            }
            return { img: c, size, center };
          }),
        );

      let darkSprites = buildSprites(DARK_COLORS);
      let lightSprites = buildSprites(LIGHT_COLORS);

      const getProfile = () => {
        const base = isMobile
          ? { stars: [600, 220, 70, 16, 5], dust: 4000, maxClouds: 50, maxMeteors: 2 }
          : { stars: [1400, 500, 160, 34, 10], dust: 10000, maxClouds: 110, maxMeteors: 3 };
        const preset = MODE_PRESETS[modeRef.current];
        const qFactor =
          ({ low: 0.45, medium: 0.72, high: 1 }[quality] || 1) * preset.densityScale;
        return {
          stars: base.stars.map((c) => Math.max(1, Math.floor(c * qFactor))),
          dust: Math.floor(base.dust * qFactor),
          maxClouds: Math.max(18, Math.floor(base.maxClouds * qFactor)),
          maxMeteors:
            modeRef.current === "main"
              ? Math.max(1, Math.floor(base.maxMeteors * 0.5))
              : base.maxMeteors,
        };
      };

      const generateNebulae = () => {
        const isDark = themeRef.current === "dark";
        bgCtx.globalCompositeOperation = "source-over";
        bgCtx.globalAlpha = 1;
        bgCtx.fillStyle = isDark ? "#050403" : "#f5f1e8";
        bgCtx.fillRect(0, 0, width, height);

        const profile = getProfile();
        const palette = isDark ? DARK_COLORS : LIGHT_COLORS;
        for (let i = 0; i < profile.dust; i++) {
          const x = Math.random() * width;
          const y = Math.random() * height;
          const dist = Math.abs(y - height / 2 + (x - width / 2) * 0.38);
          const density = Math.exp(-dist / Math.max(1, height / 4));
          if (Math.random() > density) continue;

          const size = Math.random() < 0.06 ? 2 : 1;
          bgCtx.fillStyle =
            Math.random() < 0.28
              ? palette[Math.floor(Math.random() * palette.length)]
              : isDark
                ? "rgba(255, 240, 220, 0.24)"
                : "rgba(180, 83, 9, 0.14)";
          bgCtx.globalAlpha = isDark ? Math.random() * 0.45 + 0.1 : Math.random() * 0.22 + 0.06;
          bgCtx.fillRect(x, y, size, size);
        }

        bgCtx.globalAlpha = 1;
        bgCtx.globalCompositeOperation = isDark ? "screen" : "multiply";

        const cloudColors = isDark
          ? [
              ["rgba(48, 6, 10, 0.24)", "rgba(48, 6, 10, 0)"],
              ["rgba(95, 28, 6, 0.15)", "rgba(95, 28, 6, 0)"],
              ["rgba(140, 72, 12, 0.10)", "rgba(140, 72, 12, 0)"],
            ]
          : [
              ["rgba(251, 191, 36, 0.09)", "rgba(251, 191, 36, 0)"],
              ["rgba(234, 88, 12, 0.06)", "rgba(234, 88, 12, 0)"],
            ];

        const cloudCount = Math.min(
          profile.maxClouds,
          Math.max(16, Math.floor((width * height) / 14000)),
        );
        for (let i = 0; i < cloudCount; i++) {
          const x = Math.random() * width;
          const y = Math.random() * height;
          const radius = Math.random() * (width / 3) + 60;
          const p = cloudColors[Math.floor(Math.random() * cloudColors.length)];
          const grad = bgCtx.createRadialGradient(x, y, 0, x, y, radius);
          grad.addColorStop(0, p[0]);
          grad.addColorStop(1, p[1]);
          bgCtx.fillStyle = grad;
          bgCtx.beginPath();
          bgCtx.arc(x, y, radius, 0, Math.PI * 2);
          bgCtx.fill();
        }

        bgCtx.globalCompositeOperation = "source-over";
        bgCtx.globalAlpha = 1;
      };

      const initializeStars = () => {
        stars = [];
        const profile = getProfile();
        const margin = 200;
        LAYERS.forEach((layer, layerIndex) => {
          const count = profile.stars[layerIndex];
          for (let i = 0; i < count; i++) {
            stars.push({
              x: Math.random() * (width + margin * 2) - margin,
              y: Math.random() * (height + margin * 2) - margin,
              layerIndex,
              speed: layer.speed * 58 * (0.8 + Math.random() * 0.4),
              colorIndex: Math.floor(Math.random() * DARK_COLORS.length),
              twinkler: Math.random() < 0.18,
              twinkleSpeed: Math.random() * 0.04 + 0.012,
              phase: Math.random() * Math.PI * 2,
            });
          }
        });
      };

      const renderStars = (dt: number, animate: boolean) => {
        const bounds = 200;
        const preset = MODE_PRESETS[modeRef.current];
        const spriteSet = themeRef.current === "dark" ? darkSprites : lightSprites;
        const baseAlpha = themeRef.current === "dark" ? 1 : 0.35;

        if (animate && !reducedMotion) {
          pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 5);
          pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 5);
        } else if (reducedMotion) {
          pointer.x = 0;
          pointer.y = 0;
        }

        for (let i = 0; i < stars.length; i++) {
          const star = stars[i];
          const layer = LAYERS[star.layerIndex];
          if (animate && !reducedMotion) {
            star.y += star.speed * preset.speedScale * dt;
            if (star.y > height + bounds) {
              star.y = -bounds;
              star.x = Math.random() * (width + bounds * 2) - bounds;
            }
            if (star.twinkler) {
              star.phase += star.twinkleSpeed * dt * 60;
            }
          }

          const sprite = spriteSet[star.layerIndex][star.colorIndex];
          const depthFactor = layer ? layer.speed * 18 : 0.1;
          const drawX = star.x + pointer.x * depthFactor;
          const drawY = star.y + pointer.y * depthFactor;

          if (
            drawX < -sprite.size ||
            drawX > width + sprite.size ||
            drawY < -sprite.size ||
            drawY > height + sprite.size
          ) {
            continue;
          }

          let alpha = baseAlpha;
          if (star.twinkler && !reducedMotion) {
            alpha *= 0.5 + 0.5 * Math.sin(star.phase);
          }
          ctx.globalAlpha = alpha;
          ctx.drawImage(sprite.img, drawX - sprite.center, drawY - sprite.center);
        }
        ctx.globalAlpha = 1;
      };

      const spawnMeteor = (force = false) => {
        if (reducedMotion) return;
        const profile = getProfile();
        if (!force && meteors.length >= profile.maxMeteors) return;
        const startX = Math.random() * width + width * 0.35;
        const startY = -80;
        const speed = Math.random() * 14 + 16;
        const length = Math.random() * 150 + 65;
        const angle = Math.PI / 4 + (Math.random() * 0.18 - 0.09);

        meteors.push({
          x: startX,
          y: startY,
          vx: -Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          dx: -Math.cos(angle) * length,
          dy: Math.sin(angle) * length,
          life: 1,
          decay: Math.random() * 0.018 + 0.01,
        });
      };

      const updateMeteors = (dt: number) => {
        if (reducedMotion) return;
        const preset = MODE_PRESETS[modeRef.current];
        const step = dt * 60;
        meteorTimer += dt * 1000;

        if (meteorTimer >= nextMeteorDelay) {
          meteorTimer = 0;
          nextMeteorDelay = 1700 + Math.random() * 3200;
          if (Math.random() < preset.meteorSpawnChance) {
            spawnMeteor(false);
          }
        }

        const isDark = themeRef.current === "dark";
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.x += m.vx * step;
          m.y += m.vy * step;
          m.life -= m.decay * step;
          if (m.life <= 0 || m.x < -300 || m.y > height + 300) {
            meteors.splice(i, 1);
            continue;
          }

          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x - m.dx, m.y - m.dy);
          const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.dx, m.y - m.dy);
          grad.addColorStop(
            0,
            isDark
              ? `rgba(255, 255, 255, ${m.life})`
              : `rgba(194, 65, 12, ${m.life * 0.8})`,
          );
          grad.addColorStop(0.35, `rgba(255, 140, 0, ${m.life * 0.85})`);
          grad.addColorStop(1, "rgba(184, 115, 51, 0)");

          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      };

      const emitTelemetry = (force = false) => {
        if (!force && telemetryTimer < 0.35) return;
        telemetryTimer = 0;
        telemetryCbRef.current?.({
          fps: Math.round(fps),
          quality,
          running,
          mode: modeRef.current,
        });
      };

      const renderStaticFrame = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(
          bgCanvas,
          0,
          0,
          bgCanvas.width,
          bgCanvas.height,
          0,
          0,
          width,
          height,
        );
        renderStars(0, false);
      };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);

        const pw = Math.round(width * dpr);
        const ph = Math.round(height * dpr);
        canvas.width = pw;
        canvas.height = ph;
        bgCanvas.width = pw;
        bgCanvas.height = ph;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        generateNebulae();
        initializeStars();
        renderStaticFrame();
      };

      const loop = (timestamp: number) => {
        if (!running) return;
        if (!lastTimestamp) lastTimestamp = timestamp;
        const rawDt = (timestamp - lastTimestamp) / 1000;
        lastTimestamp = timestamp;
        const dt = Math.min(rawDt, 0.05);

        fpsAcc += rawDt;
        fpsFrames += 1;
        telemetryTimer += rawDt;

        if (fpsAcc >= 0.5) {
          fps = fpsFrames / fpsAcc;
          fpsAcc = 0;
          fpsFrames = 0;
          if (fps < 28 && quality !== "low") {
            quality = quality === "high" ? "medium" : "low";
            generateNebulae();
            initializeStars();
          }
        }

        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(
          bgCanvas,
          0,
          0,
          bgCanvas.width,
          bgCanvas.height,
          0,
          0,
          width,
          height,
        );
        renderStars(dt, true);
        updateMeteors(dt);
        emitTelemetry(false);

        rafId = window.requestAnimationFrame(loop);
      };

      const start = () => {
        if (running) return;
        manualPause = false;
        if (reducedMotion) {
          renderStaticFrame();
          emitTelemetry(true);
          return;
        }
        running = true;
        lastTimestamp = 0;
        rafId = window.requestAnimationFrame(loop);
        emitTelemetry(true);
      };

      const stop = () => {
        running = false;
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        emitTelemetry(true);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (isMobile || reducedMotion) return;
        const scale = MODE_PRESETS[modeRef.current].parallaxScale;
        pointer.targetX = (e.clientX - width / 2) * 0.055 * scale;
        pointer.targetY = (e.clientY - height / 2) * 0.055 * scale;
      };

      const onVisibility = () => {
        if (document.hidden) stop();
        else if (!manualPause) start();
      };

      const onMotionChange = (e: MediaQueryListEvent) => {
        reducedMotion = e.matches;
        if (reducedMotion) {
          stop();
          renderStaticFrame();
        } else if (!manualPause) {
          start();
        }
      };

      const onPointerType = (e: MediaQueryListEvent) => {
        isMobile = e.matches;
        generateNebulae();
        initializeStars();
      };

      controllerRef.current = {
        spawnMeteor,
        togglePause: () => {
          if (running) {
            manualPause = true;
            stop();
          } else {
            start();
          }
          return running;
        },
        refreshScene: () => {
          darkSprites = buildSprites(DARK_COLORS);
          lightSprites = buildSprites(LIGHT_COLORS);
          generateNebulae();
          initializeStars();
          if (!running) renderStaticFrame();
          emitTelemetry(true);
        },
      };

      resize();
      start();

      window.addEventListener("resize", resize, { passive: true });
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      reducedQuery.addEventListener("change", onMotionChange);
      coarseQuery.addEventListener("change", onPointerType);

      return () => {
        stop();
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", onVisibility);
        reducedQuery.removeEventListener("change", onMotionChange);
        coarseQuery.removeEventListener("change", onPointerType);
      };
    }, []);

    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f6f3ed] dark:bg-[#050403]"
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              theme === "dark"
                ? mode === "main"
                  ? "radial-gradient(circle at 50% 25%, rgba(42, 6, 9, 0.34) 0%, rgba(0, 0, 0, 0.72) 68%, rgba(0, 0, 0, 0.92) 100%)"
                  : "radial-gradient(circle at 50% 42%, rgba(42, 6, 9, 0.16) 0%, rgba(0, 0, 0, 0.42) 70%, rgba(0, 0, 0, 0.88) 100%)"
                : mode === "main"
                  ? "radial-gradient(circle at 50% 25%, rgba(254, 243, 199, 0.35) 0%, rgba(246, 243, 237, 0.84) 70%, rgba(246, 243, 237, 0.96) 100%)"
                  : "radial-gradient(circle at 50% 42%, rgba(254, 243, 199, 0.25) 0%, rgba(246, 243, 237, 0.65) 70%, rgba(246, 243, 237, 0.92) 100%)",
          }}
        />
      </div>
    );
  },
);

CosmicEngine.displayName = "CosmicEngine";
