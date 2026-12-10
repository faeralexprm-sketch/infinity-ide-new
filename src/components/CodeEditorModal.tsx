import React, { useEffect, useState } from "react";
import { X, Save, Play, Code2, Check } from "lucide-react";

interface CodeEditorModalProps {
  open: boolean;
  fileName: string;
  initialContent: string;
  onSave: (newContent: string) => void;
  onClose: () => void;
}

export const CodeEditorModal: React.FC<CodeEditorModalProps> = ({
  open,
  fileName,
  initialContent,
  onSave,
  onClose,
}) => {
  const [content, setContent] = useState(initialContent);
  const [tab, setTab] = useState<"code" | "preview">("code");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setContent(initialContent);
    setSavedNotice(false);
  }, [initialContent, fileName, open]);

  if (!open) return null;

  const handleSave = () => {
    onSave(content);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const srcDoc = `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <style>
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; }
    </style>
  </head>
  <body>${content}</body>
</html>`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Редактор кода: ${fileName}`}
    >
      <div className="flex h-[82vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-300 bg-white shadow-2xl dark:border-amber-500/30 dark:bg-[#0d0806]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3 dark:border-amber-500/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <Code2 className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="truncate font-mono-tabular text-xs font-semibold text-stone-900 dark:text-amber-100">
              {fileName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 dark:border-amber-500/20 dark:bg-black/40">
              <button
                type="button"
                onClick={() => setTab("code")}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  tab === "code"
                    ? "bg-amber-600 text-white"
                    : "text-stone-600 hover:text-stone-900 dark:text-amber-200/70 dark:hover:text-white"
                }`}
              >
                Код
              </button>
              <button
                type="button"
                onClick={() => setTab("preview")}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  tab === "preview"
                    ? "bg-amber-600 text-white"
                    : "text-stone-600 hover:text-stone-900 dark:text-amber-200/70 dark:hover:text-white"
                }`}
              >
                <Play className="h-3 w-3" />
                Live Preview
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Сохранено
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Сохранить
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть редактор"
              className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:border-amber-500/20 dark:text-amber-200/70 dark:hover:bg-amber-500/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {tab === "code" ? (
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              spellCheck={false}
              aria-label="Исходный код файла"
              className="h-full w-full resize-none bg-stone-50 p-4 font-mono-tabular text-xs leading-relaxed text-stone-900 focus:outline-none dark:bg-[#070403] dark:text-amber-100"
            />
          ) : (
            <iframe
              title={`Preview: ${fileName}`}
              srcDoc={srcDoc}
              sandbox=""
              className="h-full w-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
};
