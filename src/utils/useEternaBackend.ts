import { useState, useEffect, useCallback, useMemo } from "react";

export interface PlanStep {
  id: string;
  action: "analyze" | "create-folder" | "create-file" | "edit-file" | "verify";
  label: string;
  target?: string;
  status: "queued" | "running" | "done";
}

export interface AgentPlan {
  id: string;
  type: "plan";
  sender: "bot";
  depth: number;
  prompt: string;
  title: string;
  steps: PlanStep[];
  status: "pending" | "running" | "approved" | "rejected" | "done";
  hasNext: boolean;
}

export interface TextMessage {
  id: string;
  type?: "text";
  sender: "user" | "bot";
  text: string;
}

export type ChatItem = TextMessage | AgentPlan;

export interface AgentConfig {
  name: string;
  gender: "female" | "male" | "neutral";
  voice: string;
  systemPrompt: string;
  model: string;
}

export interface TreeNode {
  id: string;
  name: string;
  path: string;
  type: "file" | "folder";
  content?: string;
  children?: TreeNode[];
}

export interface FlatFileEntry {
  path: string;
  type: "file" | "folder";
  content?: string;
}

const STORAGE_PREFIX = "eterna-unified-v2:";

const DEFAULT_AGENT: AgentConfig = {
  name: "Этерна",
  gender: "female",
  voice: "Kore",
  systemPrompt:
    "Ты — Этерна, автономный инженерный агент проекта Prometheus. Отвечай кратко, по делу, помогай проектировать и развивать экосистему Инфинити-Сити.",
  model: "gemini-4-hydrogen",
};

const DEFAULT_FILES: FlatFileEntry[] = [
  {
    path: "src/App.tsx",
    type: "file",
    content: `<div style="min-height:100vh;background:#0a0604;color:#ff8c00;font-family:sans-serif;padding:24px;">
  <h2 style="margin:0 0 8px;letter-spacing:.15em;text-transform:uppercase;">Система Этерна активна</h2>
  <p style="color:#dfa640;margin:0;font-size:14px;">Узел Инфинити-Сити синхронизирован. Live Preview обновляется в реальном времени.</p>
</div>`,
  },
  {
    path: "src/ChatInterface.tsx",
    type: "file",
    content: `<div style="min-height:100vh;background:#050403;color:#ffffff;font-family:sans-serif;padding:24px;">
  <div style="border:1px solid rgba(255,140,0,0.4);border-radius:14px;padding:16px;background:rgba(42,6,9,0.45);">
    <span style="font-size:11px;letter-spacing:.2em;color:#dfa640;">МОДУЛЬ СВЯЗИ</span>
    <h3 style="margin:6px 0;color:#ff8c00;">Нейро-шлюз Прометей</h3>
    <p style="margin:0;color:rgba(255,255,255,0.75);font-size:13px;">Рекурсивное выполнение задач и подтверждение планов.</p>
  </div>
</div>`,
  },
];

const DEFAULT_MESSAGES: ChatItem[] = [
  {
    id: "init-1",
    type: "text",
    sender: "bot",
    text: "Система инициализирована. Все модули Инфинити-Сити готовы к работе.",
  },
];

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function pathsToTree(entries: FlatFileEntry[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const entry of entries) {
    const parts = entry.path.split("/").filter(Boolean);
    let currentLevel = root;
    let accumulated = "";

    parts.forEach((part, idx) => {
      accumulated = accumulated ? `${accumulated}/${part}` : part;
      const isLast = idx === parts.length - 1;
      const nodeType = isLast ? entry.type : "folder";

      let existing = currentLevel.find(
        (n) => n.name === part && n.type === nodeType,
      );

      if (!existing) {
        existing = {
          id: accumulated,
          name: part,
          path: accumulated,
          type: nodeType,
          content: isLast && entry.type === "file" ? entry.content : undefined,
          children: nodeType === "folder" ? [] : undefined,
        };
        currentLevel.push(existing);
      } else if (
        isLast &&
        entry.type === "file" &&
        entry.content !== undefined
      ) {
        existing.content = entry.content;
      }

      if (existing.children) {
        currentLevel = existing.children;
      }
    });
  }

  return root;
}

export function useEternaBackend() {
  const [messages, setMessages] = useState<ChatItem[]>(() =>
    readStore("messages", DEFAULT_MESSAGES),
  );
  const [agent, setAgent] = useState<AgentConfig>(() =>
    readStore("agent", DEFAULT_AGENT),
  );
  const [flatFiles, setFlatFiles] = useState<FlatFileEntry[]>(() =>
    readStore("files", DEFAULT_FILES),
  );

  useEffect(() => writeStore("messages", messages), [messages]);
  useEffect(() => writeStore("agent", agent), [agent]);
  useEffect(() => writeStore("files", flatFiles), [flatFiles]);

  const tree = useMemo(() => pathsToTree(flatFiles), [flatFiles]);

  const sendUserMessage = useCallback((text: string) => {
    const msg: TextMessage = {
      id: "u-" + Date.now() + Math.random().toString(36).slice(2, 6),
      type: "text",
      sender: "user",
      text,
    };
    setMessages((prev) => [...prev, msg]);
  }, []);

  const addBotMessage = useCallback((text: string) => {
    const msg: TextMessage = {
      id: "b-" + Date.now() + Math.random().toString(36).slice(2, 6),
      type: "text",
      sender: "bot",
      text,
    };
    setMessages((prev) => [...prev, msg]);
  }, []);

  const createPlan = useCallback((plan: AgentPlan) => {
    setMessages((prev) => [...prev, plan]);
  }, []);

  const setPlanStatus = useCallback(
    (planId: string, status: AgentPlan["status"]) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.type === "plan" && m.id === planId ? { ...m, status } : m,
        ),
      );
    },
    [],
  );

  const setPlanSteps = useCallback((planId: string, steps: PlanStep[]) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.type === "plan" && m.id === planId ? { ...m, steps } : m,
      ),
    );
  }, []);

  const findPlan = useCallback(
    (planId: string): AgentPlan | undefined => {
      const found = messages.find((m) => m.type === "plan" && m.id === planId);
      return found && found.type === "plan" ? found : undefined;
    },
    [messages],
  );

  const addFile = useCallback(
    (path: string, type: "file" | "folder", content?: string) => {
      const cleanPath = path.replace(/^\/+|\/+$/g, "");
      if (!cleanPath) return;

      setFlatFiles((prev) => {
        if (prev.some((f) => f.path === cleanPath && f.type === type)) {
          return prev;
        }
        const defaultContent =
          type === "file"
            ? content ??
              `<div style="min-height:100vh;background:#0a0604;color:#ff8c00;font-family:sans-serif;padding:24px;">
  <h3 style="margin:0 0 8px;">${cleanPath}</h3>
  <p style="color:rgba(255,255,255,0.75);font-size:13px;">Модуль сгенерирован хостом Этерна.</p>
</div>`
            : undefined;
        return [...prev, { path: cleanPath, type, content: defaultContent }];
      });
    },
    [],
  );

  const saveFileContent = useCallback((path: string, content: string) => {
    setFlatFiles((prev) =>
      prev.map((f) => (f.path === path ? { ...f, content } : f)),
    );
  }, []);

  const getFileContent = useCallback(
    (path: string): string => {
      return flatFiles.find((f) => f.path === path)?.content || "";
    },
    [flatFiles],
  );

  const saveAgent = useCallback((nextAgent: AgentConfig) => {
    setAgent(nextAgent);
  }, []);

  return {
    messages,
    agent,
    tree,
    flatFiles,
    sendUserMessage,
    addBotMessage,
    createPlan,
    setPlanStatus,
    setPlanSteps,
    findPlan,
    addFile,
    saveFileContent,
    getFileContent,
    saveAgent,
  };
}
