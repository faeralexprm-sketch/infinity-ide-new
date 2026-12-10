import React, { useState } from "react";
import {
  FolderTree,
  FileCode2,
  FolderPlus,
  FilePlus2,
  Upload,
  Send,
  Settings2,
  Volume2,
  CheckCircle2,
  XCircle,
  Play,
  Terminal,
  Mic,
  ListChecks,
} from "lucide-react";
import {
  useEternaBackend,
  type AgentPlan,
  type TreeNode,
} from "../utils/useEternaBackend";
import { speak } from "../utils/tts";
import { CodeEditorModal } from "../components/CodeEditorModal";
import { AgentSettingsModal } from "../components/AgentSettingsModal";
import { ExecutionSandbox } from "../components/ExecutionSandbox";
import { EncryptedAudioModule } from "../components/EncryptedAudioModule";

interface HostScreenProps {
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
}

const FileTreeView: React.FC<{
  nodes: TreeNode[];
  depth?: number;
  onSelectFile: (path: string) => void;
}> = ({ nodes, depth = 0, onSelectFile }) => {
  return (
    <ul className="space-y-1">
      {nodes.map((node) => (
        <li key={node.id}>
          {node.type === "folder" ? (
            <div>
              <div
                className="flex items-center gap-1.5 py-1 text-xs font-semibold text-stone-700 dark:text-amber-200/85"
                style={{ paddingLeft: `${depth * 12}px` }}
              >
                <FolderTree className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{node.name}</span>
              </div>
              {node.children && node.children.length > 0 && (
                <FileTreeView
                  nodes={node.children}
                  depth={depth + 1}
                  onSelectFile={onSelectFile}
                />
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelectFile(node.path)}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
              className="flex w-full items-center gap-1.5 rounded-lg py-1.5 pr-2 text-left text-xs text-stone-700 transition hover:bg-amber-500/10 hover:text-amber-800 dark:text-amber-100/80 dark:hover:text-amber-300"
            >
              <FileCode2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate font-mono-tabular">{node.name}</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
};

export const HostScreen: React.FC<HostScreenProps> = ({ onAwardTask }) => {
  const {
    messages,
    agent,
    tree,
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
  } = useEternaBackend();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [editorFile, setEditorFile] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeToolTab, setActiveToolTab] = useState<"chat" | "sandbox" | "audio">(
    "chat",
  );
  const [newPathInput, setNewPathInput] = useState("");
  const [showNewInput, setShowNewInput] = useState<"file" | "folder" | null>(
    null,
  );

  const dispatchChat = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    sendUserMessage(clean);
    setChatError(null);
    setSending(true);

    try {
      const history = messages
        .filter((m): m is Extract<typeof m, { type?: "text" }> => m.type !== "plan")
        .slice(-6)
        .map((m) => ({
          role: m.sender === "user" ? ("user" as const) : ("model" as const),
          text: m.text,
        }));

      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: clean,
          systemInstruction: agent.systemPrompt,
          history,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(
          `${data.error || "Ошибка Gemini API"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else {
        addBotMessage(data.text || "Готово.");
        onAwardTask("host-chat-turn", "Диалог с Хостом Этерна", 15, true);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setSending(false);
    }
  };

  const handleCreateInteractivePlan = () => {
    const targetName = `src/modules/Node_${Math.random().toString(36).slice(2, 6).toUpperCase()}.tsx`;
    const plan: AgentPlan = {
      id: "plan-" + Date.now(),
      type: "plan",
      sender: "bot",
      depth: 1,
      prompt: "Генерация автономного модуля Инфинити-Сити",
      title: `Синтез модуля ${targetName}`,
      status: "pending",
      hasNext: false,
      steps: [
        {
          id: "s1",
          action: "analyze",
          label: "Аудит структуры файлового дерева",
          status: "queued",
        },
        {
          id: "s2",
          action: "create-file",
          label: `Создание ${targetName}`,
          target: targetName,
          status: "queued",
        },
        {
          id: "s3",
          action: "verify",
          label: "Верификация разметки и регистрация узла",
          status: "queued",
        },
      ],
    };
    createPlan(plan);
  };

  const handleApprovePlan = (planId: string) => {
    const plan = findPlan(planId);
    if (!plan || plan.status !== "pending") return;

    setPlanStatus(planId, "running");
    const steps = [...plan.steps];

    steps.forEach((step, idx) => {
      setTimeout(() => {
        const updated = steps.map((s, i) => ({
          ...s,
          status:
            i < idx
              ? ("done" as const)
              : i === idx
                ? ("running" as const)
                : ("queued" as const),
        }));
        setPlanSteps(planId, updated);

        if (step.action === "create-file" && step.target) {
          addFile(step.target, "file");
        }

        if (idx === steps.length - 1) {
          setTimeout(() => {
            setPlanSteps(
              planId,
              steps.map((s) => ({ ...s, status: "done" as const })),
            );
            setPlanStatus(planId, "done");
            addBotMessage(`План «${plan.title}» успешно выполнен.`);
            onAwardTask(`plan-${planId}`, `Выполнен план Хоста: ${plan.title}`, 50, true);
          }, 260);
        }
      }, idx * 280);
    });
  };

  const handleCreateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPathInput.trim() || !showNewInput) return;
    addFile(newPathInput.trim(), showNewInput);
    setNewPathInput("");
    setShowNewInput(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    addFile(`uploads/${file.name}`, "file", text);
    onAwardTask("host-upload-file", `Импорт файла ${file.name} в Хост`, 15, true);
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-sm backdrop-blur-md lg:w-72 dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-amber-100">
            Файловая система
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowNewInput(showNewInput === "file" ? null : "file")}
              aria-label="Новый файл"
              title="Новый файл"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-amber-500/50 dark:border-amber-500/20 dark:text-amber-300"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setShowNewInput(showNewInput === "folder" ? null : "folder")
              }
              aria-label="Новая папка"
              title="Новая папка"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-amber-500/50 dark:border-amber-500/20 dark:text-amber-300"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
            <label
              title="Загрузить файл"
              className="cursor-pointer rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-amber-500/50 dark:border-amber-500/20 dark:text-amber-300"
            >
              <Upload className="h-3.5 w-3.5" />
              <input
                type="file"
                accept=".txt,.html,.tsx,.ts,.json,.md,.svg"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {showNewInput && (
          <form onSubmit={handleCreateEntry} className="mb-3 flex gap-1.5">
            <input
              type="text"
              value={newPathInput}
              onChange={(e) => setNewPathInput(e.target.value)}
              placeholder={
                showNewInput === "file" ? "src/NewNode.tsx" : "src/services"
              }
              className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/25 dark:bg-black/50 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white"
            >
              OK
            </button>
          </form>
        )}

        <div className="flex-1 overflow-y-auto pr-1">
          <FileTreeView nodes={tree} onSelectFile={(p) => setEditorFile(p)} />
        </div>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:border-amber-500/50 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200"
        >
          <Settings2 className="h-3.5 w-3.5" />
          Настройки агента ({agent.name})
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white/90 px-4 py-3 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveToolTab("chat")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeToolTab === "chat"
                  ? "bg-amber-600 text-white"
                  : "text-stone-600 hover:bg-stone-100 dark:text-amber-200/80 dark:hover:bg-white/5"
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Агентный Чат & Планы
            </button>
            <button
              type="button"
              onClick={() => setActiveToolTab("sandbox")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeToolTab === "sandbox"
                  ? "bg-amber-600 text-white"
                  : "text-stone-600 hover:bg-stone-100 dark:text-amber-200/80 dark:hover:bg-white/5"
              }`}
            >
              <Terminal className="h-3.5 w-3.5" />
              Sandbox REPL
            </button>
            <button
              type="button"
              onClick={() => setActiveToolTab("audio")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                activeToolTab === "audio"
                  ? "bg-amber-600 text-white"
                  : "text-stone-600 hover:bg-stone-100 dark:text-amber-200/80 dark:hover:bg-white/5"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              AES Audio
            </button>
          </div>

          <button
            type="button"
            onClick={handleCreateInteractivePlan}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
          >
            <Play className="h-3.5 w-3.5" />
            Создать План-Задачу (+50 pts)
          </button>
        </div>

        {activeToolTab === "sandbox" && (
          <ExecutionSandbox
            onRunSuccess={(lang) =>
              onAwardTask(
                `sandbox-${lang}`,
                `Запуск кода (${lang}) в Sandbox REPL`,
                25,
                true,
              )
            }
          />
        )}

        {activeToolTab === "audio" && (
          <EncryptedAudioModule
            onSendTranscript={(t) => {
              setActiveToolTab("chat");
              void dispatchChat(t);
            }}
          />
        )}

        {activeToolTab === "chat" && (
          <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white/90 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((item) => {
                if (item.type === "plan") {
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-amber-400/50 bg-amber-50/70 p-4 dark:border-amber-500/35 dark:bg-amber-950/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                            План Хоста · {item.status.toUpperCase()}
                          </span>
                          <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                            {item.title}
                          </h3>
                        </div>

                        {item.status === "pending" && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleApprovePlan(item.id)}
                              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Утвердить
                            </button>
                            <button
                              type="button"
                              onClick={() => setPlanStatus(item.id, "rejected")}
                              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-white/15 dark:bg-black/40 dark:text-white"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Отклонить
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 space-y-1.5">
                        {item.steps.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-1.5 text-xs dark:bg-black/40"
                          >
                            <span className="text-stone-800 dark:text-amber-100">
                              {s.label}
                            </span>
                            <span className="font-mono-tabular text-[11px] font-semibold uppercase text-amber-700 dark:text-amber-400">
                              {s.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                const isUser = item.sender === "user";
                return (
                  <div
                    key={item.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        isUser
                          ? "bg-amber-600 text-white"
                          : "border border-stone-200 bg-stone-50 text-stone-900 dark:border-amber-500/20 dark:bg-black/50 dark:text-amber-50"
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{item.text}</div>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() =>
                            speak(item.text, {
                              voice: agent.voice,
                              gender: agent.gender,
                            })
                          }
                          aria-label="Озвучить сообщение"
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                        >
                          <Volume2 className="h-3 w-3" />
                          Озвучить
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {chatError && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                  {chatError}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const current = input;
                setInput("");
                void dispatchChat(current);
              }}
              className="flex gap-2 border-t border-stone-200 p-3 dark:border-amber-500/20"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Команда агенту ${agent.name}...`}
                className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? "Думает..." : "Отправить"}
              </button>
            </form>
          </div>
        )}
      </div>

      <CodeEditorModal
        open={Boolean(editorFile)}
        fileName={editorFile || ""}
        initialContent={editorFile ? getFileContent(editorFile) : ""}
        onSave={(nextContent) => {
          if (editorFile) {
            saveFileContent(editorFile, nextContent);
            onAwardTask("host-edit-file", `Обновлён файл ${editorFile}`, 15, true);
          }
        }}
        onClose={() => setEditorFile(null)}
      />

      <AgentSettingsModal
        open={settingsOpen}
        agent={agent}
        onSave={saveAgent}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
