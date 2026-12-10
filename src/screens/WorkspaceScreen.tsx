import React, { useEffect, useState } from "react";
import {
  FolderKanban,
  Search,
  FileText,
  StickyNote,
  LogOut,
  Plus,
  Upload,
  ArrowRight,
  Info,
} from "lucide-react";
import type { User } from "firebase/auth";
import {
  getWorkspaceAccessToken,
  googleWorkspaceSignIn,
  initWorkspaceAuth,
  workspaceLogout,
} from "../utils/workspaceAuth";

interface WorkspaceScreenProps {
  onSendDocToAnalyzer: (title: string, text: string) => void;
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
}

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

interface KeepNote {
  id: string;
  title: string;
  textContent: string;
  updatedAt: string;
}

const KEEP_STORAGE_KEY = "prometheus_keep_notes_v1";

export const WorkspaceScreen: React.FC<WorkspaceScreenProps> = ({
  onSendDocToAnalyzer,
  onAwardTask,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(getWorkspaceAccessToken());
  const [authError, setAuthError] = useState<string | null>(null);

  const [driveQuery, setDriveQuery] = useState("");
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);

  const [docContent, setDocContent] = useState<{
    title: string;
    text: string;
  } | null>(null);

  // Local + Takeout Keep Notes
  const [notes, setNotes] = useState<KeepNote[]>(() => {
    try {
      const raw = localStorage.getItem(KEEP_STORAGE_KEY);
      return raw
        ? (JSON.parse(raw) as KeepNote[])
        : [
            {
              id: "keep-init",
              title: "Инфинити-Сити · Релиз-план",
              textContent:
                "Проверить интеграцию Drive и Docs перед фазой развёртывания.",
              updatedAt: new Date().toLocaleDateString("ru-RU"),
            },
          ];
    } catch {
      return [];
    }
  });
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  useEffect(() => {
    localStorage.setItem(KEEP_STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    const unsub = initWorkspaceAuth(
      (u, t) => {
        setUser(u);
        setToken(t);
      },
      () => {
        setUser(null);
        setToken(null);
      },
    );
    return () => unsub();
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      const res = await googleWorkspaceSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        onAwardTask("workspace-oauth-connect", "Авторизация Google Workspace", 20, true);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Не удалось войти через Google.",
      );
    }
  };

  const handleSignOut = async () => {
    await workspaceLogout();
    setUser(null);
    setToken(null);
    setDriveFiles([]);
    setDocContent(null);
  };

  const handleListDrive = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const activeToken = token || getWorkspaceAccessToken();
    if (!activeToken) {
      setAuthError("Сначала выполните вход в Google аккаунт.");
      return;
    }
    setDriveLoading(true);
    setAuthError(null);
    try {
      const res = await fetch(
        `/api/workspace/drive/files?q=${encodeURIComponent(driveQuery)}`,
        {
          headers: { Authorization: `Bearer ${activeToken}` },
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error?.message || data.error || "Ошибка Drive API.");
      } else {
        setDriveFiles(data.files || []);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Сетевая ошибка Drive.");
    } finally {
      setDriveLoading(false);
    }
  };

  const handleOpenGoogleDoc = async (file: DriveFile) => {
    const activeToken = token || getWorkspaceAccessToken();
    if (!activeToken) return;
    setAuthError(null);
    try {
      const res = await fetch(
        `/api/workspace/docs/read?documentId=${encodeURIComponent(file.id)}`,
        {
          headers: { Authorization: `Bearer ${activeToken}` },
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error?.message || data.error || "Ошибка чтения документа.");
      } else {
        setDocContent({ title: data.title, text: data.text });
        onAwardTask("workspace-doc-read", `Чтение Google Документа ${data.title}`, 20, true);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Сетевая ошибка Docs.");
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    setNotes((prev) => [
      {
        id: "k-" + Date.now(),
        title: noteTitle.trim() || "Заметка",
        textContent: noteBody.trim(),
        updatedAt: new Date().toLocaleTimeString("ru-RU"),
      },
      ...prev,
    ]);
    setNoteTitle("");
    setNoteBody("");
    onAwardTask("workspace-keep-note", "Создание заметки Keep", 15, true);
  };

  const handleImportTakeout = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as {
        title?: string;
        textContent?: string;
      };
      setNotes((prev) => [
        {
          id: "tk-" + Date.now(),
          title: parsed.title || file.name,
          textContent: parsed.textContent || "",
          updatedAt: new Date().toLocaleTimeString("ru-RU"),
        },
        ...prev,
      ]);
    } catch {
      setAuthError("Неверный формат Takeout JSON для Keep.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <FolderKanban className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              Google Workspace · Drive, Docs & Keep
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              Клиентская OAuth 2.0 авторизация с передачей токена в памяти
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!user || !token ? (
            <button
              type="button"
              onClick={handleSignIn}
              className="gsi-material-button"
            >
              <div className="gsi-material-button-content-wrapper">
                <div className="gsi-material-button-icon">
                  <svg viewBox="0 0 48 48" className="block h-full w-full">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </div>
                <span className="gsi-material-button-contents">
                  Sign in with Google
                </span>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-800 dark:text-amber-100">
                {user.email || user.displayName}
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:border-amber-500/25 dark:text-amber-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                Выйти
              </button>
            </div>
          )}
        </div>
      </div>

      {authError && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
          {authError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Google Drive & Docs
            </h2>
          </div>

          <form onSubmit={handleListDrive} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={driveQuery}
                onChange={(e) => setDriveQuery(e.target.value)}
                placeholder="Поиск файлов на Google Диске..."
                className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pl-8 pr-3 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={driveLoading}
              className="whitespace-nowrap shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {driveLoading ? "Загрузка..." : "Список файлов"}
            </button>
          </form>

          <div className="max-h-60 space-y-2 overflow-y-auto">
            {driveFiles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500 dark:border-white/15 dark:text-amber-200/50">
                Авторизуйтесь и нажмите «Список файлов», чтобы просмотреть документы Google Drive.
              </div>
            ) : (
              driveFiles.map((f) => {
                const isDoc =
                  f.mimeType === "application/vnd.google-apps.document";
                return (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-white/10 dark:bg-black/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-stone-900 dark:text-white">
                        {f.name}
                      </div>
                      <div className="truncate text-[10px] text-stone-500 dark:text-amber-200/60">
                        {f.mimeType}
                      </div>
                    </div>
                    {isDoc && (
                      <button
                        type="button"
                        onClick={() => handleOpenGoogleDoc(f)}
                        className="whitespace-nowrap shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300"
                      >
                        Прочитать
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {docContent && (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-50/70 p-4 text-xs dark:bg-amber-950/20">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-stone-900 dark:text-white">
                  {docContent.title}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onSendDocToAnalyzer(docContent.title, docContent.text)
                  }
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white"
                >
                  В Анализатор
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
              <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-sans text-xs text-stone-800 dark:text-amber-100/85">
                {docContent.text || "(Пустой документ)"}
              </pre>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
              <StickyNote className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Заметки Keep & Takeout
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300 px-2.5 py-1 text-[11px] font-semibold text-stone-700 dark:border-amber-500/25 dark:text-amber-200">
              <Upload className="h-3 w-3" />
              Импорт JSON
              <input
                type="file"
                accept=".json"
                onChange={handleImportTakeout}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-50/60 p-3 text-[11px] text-stone-700 dark:bg-amber-950/20 dark:text-amber-200/80">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              Google Keep API доступен только корпоративным Workspace-доменам с domain-wide delegation. Заметки создаются локально или импортируются из Google Takeout JSON.
            </span>
          </div>

          <form onSubmit={handleAddNote} className="space-y-2">
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Заголовок заметки..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
            />
            <textarea
              rows={2}
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Текст заметки для последующего анализа..."
              className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white dark:bg-amber-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Сохранить заметку (+15 pts)
            </button>
          </form>

          <div className="max-h-52 space-y-2 overflow-y-auto">
            {notes.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs dark:border-white/10 dark:bg-black/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-stone-900 dark:text-white">
                    {n.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSendDocToAnalyzer(n.title, n.textContent)}
                    className="text-[11px] font-semibold text-amber-700 hover:underline dark:text-amber-400"
                  >
                    Анализировать
                  </button>
                </div>
                <p className="mt-1 text-stone-600 dark:text-amber-100/75">
                  {n.textContent}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
