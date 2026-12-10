import { useCallback, useEffect, useRef, useState } from "react";
import { Sun, Moon, Trophy, Sparkles } from "lucide-react";
import {
  CosmicEngine,
  type CosmicEngineHandle,
} from "./components/CosmicEngine";
import { ScoreDrawerModal } from "./components/ScoreDrawerModal";
import {
  createNewProfile,
  deleteProfile,
  loadProfile,
  loadThemeMode,
  saveProfile,
  saveThemeMode,
  type BeingForm,
  type ThemeMode,
  type UserProfile,
} from "./utils/profileStorage";
import {
  awardTaskPoints,
  createInitialScoreState,
  discoverSecret,
  evaluateChoiceAndScore,
  type ScoreState,
} from "./utils/scoreEngine";
import { LandingScreen } from "./screens/LandingScreen";
import { ProfileCreation } from "./screens/ProfileCreation";
import { HubScreen, type ScreenRoute } from "./screens/HubScreen";
import { HostScreen } from "./screens/HostScreen";
import { StudioScreen } from "./screens/StudioScreen";
import { IntelligenceScreen } from "./screens/IntelligenceScreen";
import { WorkspaceScreen } from "./screens/WorkspaceScreen";
import { EternaCityScreen } from "./screens/EternaCityScreen";
import { GodBridgeScreen } from "./screens/GodBridgeScreen";
import { AgentProfileScreen } from "./screens/AgentProfileScreen";
import { VibeArchitectScreen } from "./screens/VibeArchitectScreen";

const SCORE_STORAGE_KEY = "prometheus_score_v1";

const VALID_ROUTES: ScreenRoute[] = [
  "landing",
  "init",
  "hub",
  "host",
  "studio",
  "intelligence",
  "workspace",
  "eterna",
  "god-bridge",
  "profile",
  "vibe",
];

const NAV_ITEMS: Array<{ route: ScreenRoute; label: string }> = [
  { route: "hub", label: "Хаб" },
  { route: "host", label: "Хост" },
  { route: "studio", label: "Студия" },
  { route: "intelligence", label: "Интеллект" },
  { route: "workspace", label: "Workspace" },
  { route: "eterna", label: "Этерна" },
  { route: "god-bridge", label: "Страж" },
  { route: "vibe", label: "Vibe" },
  { route: "profile", label: "Профиль" },
];

function readInitialScore(): ScoreState {
  try {
    const raw = localStorage.getItem(SCORE_STORAGE_KEY);
    if (!raw) return createInitialScoreState();
    const parsed = JSON.parse(raw) as Partial<ScoreState>;
    return {
      total: typeof parsed.total === "number" ? parsed.total : 0,
      tasksCompleted:
        typeof parsed.tasksCompleted === "number" ? parsed.tasksCompleted : 0,
      correctChoices:
        typeof parsed.correctChoices === "number" ? parsed.correctChoices : 0,
      secretsFound: Array.isArray(parsed.secretsFound)
        ? parsed.secretsFound
        : [],
      claimedMilestones: Array.isArray(parsed.claimedMilestones)
        ? parsed.claimedMilestones
        : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
    };
  } catch {
    return createInitialScoreState();
  }
}

function parseRouteFromHash(): ScreenRoute | null {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (VALID_ROUTES.includes(raw as ScreenRoute)) {
    return raw as ScreenRoute;
  }
  return null;
}

export default function App() {
  const cosmicRef = useRef<CosmicEngineHandle | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile());
  const [score, setScore] = useState<ScoreState>(() => readInitialScore());
  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [cosmosPaused, setCosmosPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [preloadedDoc, setPreloadedDoc] = useState<{
    title: string;
    text: string;
  } | null>(null);

  const [route, setRoute] = useState<ScreenRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get("autostart") === "1";
    const hashRoute = parseRouteFromHash();

    if (autostart) {
      if (!loadProfile()) {
        const autoProfile = createNewProfile(
          "KaN",
          "Алекс Кан",
          "Оператор системы Prometheus Infinity (Autostart).",
          undefined,
          "prometheus",
        );
        saveProfile(autoProfile);
      }
      return hashRoute && hashRoute !== "landing" && hashRoute !== "init"
        ? hashRoute
        : "hub";
    }

    if (hashRoute) {
      if (hashRoute !== "landing" && hashRoute !== "init" && !loadProfile()) {
        return "init";
      }
      return hashRoute;
    }

    return "landing";
  });

  // Sync autostart default profile to React state on mount
  useEffect(() => {
    const existing = loadProfile();
    if (existing && !profile) {
      setProfile(existing);
    }
  }, [profile]);

  // Sync theme to document root class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveThemeMode(theme);
  }, [theme]);

  // Persist score
  useEffect(() => {
    try {
      localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(score));
    } catch {
      // ignore
    }
  }, [score]);

  // Sync hash navigation
  const navigate = useCallback((nextRoute: ScreenRoute) => {
    setRoute(nextRoute);
    const targetHash = `#/${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseRouteFromHash();
      if (parsed) setRoute(parsed);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const handleAwardTask = useCallback(
    (taskId: string, label: string, points: number, unique = false) => {
      setScore((prev) => {
        const res = awardTaskPoints(prev, taskId, label, points, unique);
        if (res.awarded > 0) {
          showToast(`+${res.awarded} pts · ${label}`);
        }
        return res.nextState;
      });
    },
    [showToast],
  );

  const handleEvaluateChoice = useCallback(
    (
      choiceId: string,
      selected: string,
      correct: string,
      label: string,
      points = 40,
    ): boolean => {
      let ok = false;
      setScore((prev) => {
        const res = evaluateChoiceAndScore(
          prev,
          choiceId,
          selected,
          correct,
          label,
          points,
        );
        ok = res.isCorrect;
        if (res.awarded > 0) {
          showToast(`+${res.awarded} pts · Верное решение!`);
        }
        return res.nextState;
      });
      return selected.trim().toLowerCase() === correct.trim().toLowerCase();
    },
    [showToast],
  );

  const handleDiscoverSecret = useCallback(
    (secretId: string) => {
      setScore((prev) => {
        const res = discoverSecret(prev, secretId);
        if (res.discovered && res.secret) {
          showToast(`Секрет найден (+${res.awarded} pts): ${res.secret.title}`);
        }
        return res.nextState;
      });
    },
    [showToast],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const handleStartFromLanding = () => {
    if (profile) {
      navigate("hub");
    } else {
      navigate("init");
    }
  };

  const handleCompleteProfile = (created: UserProfile) => {
    saveProfile(created);
    setProfile(created);
    handleAwardTask("profile-initiation", "Инициация гражданина в Инфинити-Сити", 25, true);
    navigate("hub");
  };

  const handleUpdateProfile = (next: UserProfile) => {
    saveProfile(next);
    setProfile(next);
  };

  const handleUpdateForm = (form: BeingForm) => {
    if (!profile) return;
    const updated = { ...profile, beingForm: form };
    saveProfile(updated);
    setProfile(updated);
  };

  const handleUpgradeEstate = () => {
    if (!profile) return;
    const updated = { ...profile, realEstateMb: profile.realEstateMb + 256 };
    saveProfile(updated);
    setProfile(updated);
    handleAwardTask("eterna-upgrade-estate", "Расширение участка Этерны (+256 MB)", 15, false);
  };

  const handleResetProfile = () => {
    deleteProfile();
    setProfile(null);
    navigate("init");
  };

  const showTopNav = route !== "landing" && route !== "init" && profile !== null;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#f6f3ed] text-stone-900 transition-colors duration-300 dark:bg-[#050403] dark:text-amber-50">
      <CosmicEngine
        ref={cosmicRef}
        mode={route === "landing" ? "landing" : "main"}
        theme={theme}
      />

      {showTopNav && (
        <div className="relative z-20 shrink-0 border-b border-stone-200/80 bg-white/85 backdrop-blur-xl dark:border-amber-500/20 dark:bg-[#0a0604]/85">
          <header className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => navigate("hub")}
              className="font-heading whitespace-nowrap shrink-0 text-sm font-bold tracking-[0.18em] text-stone-900 transition hover:text-amber-700 dark:text-amber-300 dark:hover:text-amber-200"
            >
              PROMETHEUS
            </button>

            <nav
              aria-label="Основная навигация"
              className="scrollbar-hide hidden flex-1 items-center gap-1 overflow-x-auto px-2 md:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => navigate(item.route)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-amber-600 text-white shadow-sm"
                        : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900 dark:text-amber-200/75 dark:hover:bg-white/10 dark:hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setScoreModalOpen(true)}
                aria-label="Открыть журнал очков"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span className="font-mono-tabular">{score.total} pts</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Переключить на светлую тему"
                    : "Переключить на тёмную тему"
                }
                title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white/80 text-stone-700 hover:border-amber-500/60 dark:border-amber-500/25 dark:bg-black/40 dark:text-amber-300"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </header>

          <nav
            aria-label="Мобильная навигация"
            className="flex flex-wrap items-center gap-1 border-t border-stone-200/60 px-3 py-2 md:hidden dark:border-amber-500/15"
          >
            {NAV_ITEMS.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-amber-600 text-white shadow-sm"
                      : "text-stone-600 hover:bg-stone-200/70 dark:text-amber-200/75 dark:hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}

      <main className="relative z-10 flex-1 overflow-y-auto">
        {route === "landing" && (
          <LandingScreen
            theme={theme}
            onToggleTheme={toggleTheme}
            onStart={handleStartFromLanding}
            secretFound={score.secretsFound.includes("secret-origins-constellation")}
            onDiscoverSecret={handleDiscoverSecret}
          />
        )}

        {route === "init" && (
          <ProfileCreation onComplete={handleCompleteProfile} />
        )}

        {route === "hub" && profile && (
          <HubScreen
            profile={profile}
            score={score}
            cosmosPaused={cosmosPaused}
            onUpdateForm={handleUpdateForm}
            onNavigate={navigate}
            onOpenScoreModal={() => setScoreModalOpen(true)}
            onToggleCosmos={() => {
              const running = cosmicRef.current?.togglePause() ?? true;
              setCosmosPaused(!running);
            }}
            onSpawnMeteor={() => cosmicRef.current?.spawnMeteor(true)}
          />
        )}

        {route === "host" && <HostScreen onAwardTask={handleAwardTask} />}

        {route === "studio" && <StudioScreen onAwardTask={handleAwardTask} />}

        {route === "intelligence" && (
          <IntelligenceScreen
            preloadedDocText={preloadedDoc}
            onAwardTask={handleAwardTask}
            onEvaluateChoice={handleEvaluateChoice}
          />
        )}

        {route === "workspace" && (
          <WorkspaceScreen
            onAwardTask={handleAwardTask}
            onSendDocToAnalyzer={(title, text) => {
              setPreloadedDoc({ title, text });
              navigate("intelligence");
            }}
          />
        )}

        {route === "eterna" && profile && (
          <EternaCityScreen
            profile={profile}
            onUpgradeEstate={handleUpgradeEstate}
            secretFound={score.secretsFound.includes("secret-cryo-coordinates")}
            onDiscoverSecret={handleDiscoverSecret}
          />
        )}

        {route === "god-bridge" && (
          <GodBridgeScreen
            onAwardTask={handleAwardTask}
            secretFound={score.secretsFound.includes("secret-sentinel-vault")}
            onDiscoverSecret={handleDiscoverSecret}
          />
        )}

        {route === "profile" && profile && (
          <AgentProfileScreen
            profile={profile}
            score={score}
            onUpdateProfile={handleUpdateProfile}
            onResetProfile={handleResetProfile}
          />
        )}

        {route === "vibe" && (
          <VibeArchitectScreen
            secretFound={score.secretsFound.includes("secret-vibe-monolith")}
            onDiscoverSecret={handleDiscoverSecret}
            onAwardTask={handleAwardTask}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-amber-500/50 bg-stone-950/95 px-4 py-2.5 text-xs font-semibold text-amber-200 shadow-2xl animate-fade-in"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          <span>{toast}</span>
        </div>
      )}

      <ScoreDrawerModal
        open={scoreModalOpen}
        score={score}
        onClose={() => setScoreModalOpen(false)}
        onResetScore={() => setScore(createInitialScoreState())}
      />
    </div>
  );
}
