export type ScoreCategory = "task" | "choice" | "secret";

export interface ScoreEvent {
  id: string;
  category: ScoreCategory;
  label: string;
  points: number;
  timestamp: string;
}

export interface SecretDefinition {
  id: string;
  title: string;
  hint: string;
  location: string;
  points: number;
}

export interface ScoreState {
  total: number;
  tasksCompleted: number;
  correctChoices: number;
  secretsFound: string[];
  claimedMilestones: string[];
  history: ScoreEvent[];
}

export const HIDDEN_SECRETS: SecretDefinition[] = [
  {
    id: "secret-origins-constellation",
    title: "Искра Origins: Скрытое созвездие",
    hint: "Нажмите на орбитальное кольцо над заголовком Origins.",
    location: "Origins Prologue",
    points: 75,
  },
  {
    id: "secret-cryo-coordinates",
    title: "Координаты Крио-Сектора ACS",
    hint: "Активируйте скрытую диагностику Аванпоста ACS в Этерне.",
    location: "Infiniti-City · Этерна",
    points: 75,
  },
  {
    id: "secret-sentinel-vault",
    title: "Ключ Стража Aegis-X",
    hint: "Проведите сканирование контрольной фразы PRM-ORIGINS-LOCK в God-Bridge.",
    location: "God-Bridge · Sentinel",
    points: 75,
  },
  {
    id: "secret-vibe-monolith",
    title: "Кодекс Архитектора Этерны",
    hint: "Добавьте 3 паттерна в избранное и раскройте шифр в Vibe Architect.",
    location: "Vibe Architect",
    points: 75,
  },
];

export function createInitialScoreState(): ScoreState {
  return {
    total: 0,
    tasksCompleted: 0,
    correctChoices: 0,
    secretsFound: [],
    claimedMilestones: [],
    history: [],
  };
}

export function awardTaskPoints(
  state: ScoreState,
  taskId: string,
  label: string,
  points: number,
  unique = false,
): { nextState: ScoreState; awarded: number } {
  if (points <= 0) return { nextState: state, awarded: 0 };
  if (unique && state.claimedMilestones.includes(taskId)) {
    return { nextState: state, awarded: 0 };
  }

  const event: ScoreEvent = {
    id: `${taskId}-${Date.now()}`,
    category: "task",
    label,
    points,
    timestamp: new Date().toISOString(),
  };

  return {
    awarded: points,
    nextState: {
      ...state,
      total: state.total + points,
      tasksCompleted: state.tasksCompleted + 1,
      claimedMilestones: unique
        ? [...state.claimedMilestones, taskId]
        : state.claimedMilestones,
      history: [event, ...state.history].slice(0, 30),
    },
  };
}

export function evaluateChoiceAndScore(
  state: ScoreState,
  choiceId: string,
  selected: string,
  correct: string,
  label: string,
  points = 40,
): { nextState: ScoreState; isCorrect: boolean; awarded: number } {
  const isCorrect = selected.trim().toLowerCase() === correct.trim().toLowerCase();
  if (!isCorrect || state.claimedMilestones.includes(choiceId)) {
    return { nextState: state, isCorrect, awarded: 0 };
  }

  const event: ScoreEvent = {
    id: `${choiceId}-${Date.now()}`,
    category: "choice",
    label,
    points,
    timestamp: new Date().toISOString(),
  };

  return {
    isCorrect: true,
    awarded: points,
    nextState: {
      ...state,
      total: state.total + points,
      correctChoices: state.correctChoices + 1,
      claimedMilestones: [...state.claimedMilestones, choiceId],
      history: [event, ...state.history].slice(0, 30),
    },
  };
}

export function discoverSecret(
  state: ScoreState,
  secretId: string,
): { nextState: ScoreState; discovered: boolean; awarded: number; secret?: SecretDefinition } {
  const secret = HIDDEN_SECRETS.find((s) => s.id === secretId);
  if (!secret || state.secretsFound.includes(secretId)) {
    return { nextState: state, discovered: false, awarded: 0, secret };
  }

  const event: ScoreEvent = {
    id: `${secretId}-${Date.now()}`,
    category: "secret",
    label: `Секрет: ${secret.title}`,
    points: secret.points,
    timestamp: new Date().toISOString(),
  };

  return {
    discovered: true,
    awarded: secret.points,
    secret,
    nextState: {
      ...state,
      total: state.total + secret.points,
      secretsFound: [...state.secretsFound, secretId],
      history: [event, ...state.history].slice(0, 30),
    },
  };
}
