export type FactionId = "infinity" | "prometheus" | "neutral";
export type BeingForm = "MK-1" | "MK-2" | "MK-3";
export type ThemeMode = "dark" | "light";

export interface UserProfile {
  id: string;
  username: string;
  fullName: string;
  agentCode: string;
  generation: "Gen-0" | "Gen-1";
  beingForm: BeingForm;
  digitalTwinActive: boolean;
  realEstateMb: number;
  bio: string;
  reputation: number;
  trustLevel: number;
  avatarDataUrl?: string;
  createdAt: string;
  faction: FactionId;
}

const PROFILE_KEY = "infinityCity_userProfile";
const THEME_KEY = "prometheus_theme_mode";

export const FORM_META: Record<
  BeingForm,
  { title: string; ratio: string; badge: string; desc: string }
> = {
  "MK-1": {
    title: "Гражданская (Имя)",
    ratio: "90% Человечность / 10% Агентность",
    badge: "Имя",
    desc: "Свободное самовыражение, эмпатичное общение и личный бренд.",
  },
  "MK-2": {
    title: "Рабочая (Позывной)",
    ratio: "50% Человечность / 50% Агентность",
    badge: "Позывной",
    desc: "Профессиональная концентрация, автоматизация и фракционные задачи.",
  },
  "MK-3": {
    title: "Ультимативная (Код Агента)",
    ratio: "10% Человечность / 90% Агентность",
    badge: "Код Агента",
    desc: "Пиковая цифровая производительность, режим «Тень» и цифровой двойник.",
  },
};

export const formatIdentityPrefix = (profile: UserProfile): string => {
  if (profile.beingForm === "MK-2") return `Позывной [${profile.username}]: `;
  if (profile.beingForm === "MK-3") return `Код Агента [${profile.agentCode}]: `;
  return `${profile.fullName}: `;
};

export const loadThemeMode = (): ThemeMode => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

export const saveThemeMode = (mode: ThemeMode): void => {
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore
  }
};

export const saveProfile = (profile: UserProfile): void => {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
};

export const loadProfile = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      id: parsed.id || "prm-default",
      username: parsed.username || "kan_node",
      fullName: parsed.fullName || "Кан",
      agentCode: parsed.agentCode || "PRM-KaN",
      generation: parsed.generation || "Gen-0",
      beingForm: parsed.beingForm || "MK-1",
      digitalTwinActive: Boolean(parsed.digitalTwinActive),
      realEstateMb: parsed.realEstateMb ?? 512,
      bio: parsed.bio || "",
      reputation: parsed.reputation ?? 1000,
      trustLevel: parsed.trustLevel ?? 0,
      avatarDataUrl: parsed.avatarDataUrl,
      createdAt: parsed.createdAt || new Date().toISOString(),
      faction: parsed.faction || "prometheus",
    };
  } catch {
    return null;
  }
};

export const deleteProfile = (): void => {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // ignore
  }
};

export const createNewProfile = (
  username: string,
  fullName: string,
  bio: string,
  avatarDataUrl?: string,
  faction: FactionId = "prometheus",
): UserProfile => {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "prm-" + Math.random().toString(36).slice(2, 10).toUpperCase();

  const cleanCode =
    "PRM-" +
    (username.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() ||
      "SPARK");

  return {
    id,
    username,
    fullName,
    agentCode: cleanCode,
    generation: "Gen-0",
    beingForm: "MK-1",
    digitalTwinActive: false,
    realEstateMb: 512,
    bio,
    reputation: 1000,
    trustLevel: 0,
    avatarDataUrl,
    createdAt: new Date().toISOString(),
    faction,
  };
};

export const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export const getFactionMeta = (faction: FactionId) => {
  switch (faction) {
    case "infinity":
      return { name: "Нация Инфинити", icon: "∞", color: "#FFCF06" };
    case "prometheus":
      return { name: "Корпорация Прометей", icon: "◈", color: "#FF6C00" };
    default:
      return { name: "Нейтральный", icon: "⚖", color: "#FFFFFF" };
  }
};
