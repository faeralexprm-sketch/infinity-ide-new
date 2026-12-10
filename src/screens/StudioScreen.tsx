import React, { useMemo, useState } from "react";
import {
  Palette,
  Layers,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Download,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  STARTER_PROMETHEUS_SVG,
  extractSvgInspector,
  reorderSvgLayer,
  restyleSvgLayer,
  sanitizeSvg,
  toggleSvgLayer,
  updateSvgText,
} from "../utils/svgLayerUtils";
import { fileToDataUrl } from "../utils/profileStorage";

interface StudioScreenProps {
  onAwardTask: (taskId: string, label: string, points: number, unique?: boolean) => void;
}

const SWATCHES = ["#ff6c00", "#ffcf06", "#ef4444", "#10b981", "#38bdf8", "#ffffff", "#0c0705"];

export const StudioScreen: React.FC<StudioScreenProps> = ({ onAwardTask }) => {
  const [tab, setTab] = useState<"svg" | "image">("svg");

  // SVG Layers State
  const [svgPrompt, setSvgPrompt] = useState(
    "Minimalist cyber-futuristic Prometheus Infinity orbital badge emblem with gold and obsidian rings",
  );
  const [svgMarkup, setSvgMarkup] = useState<string>(STARTER_PROMETHEUS_SVG);
  const [rawImportOpen, setRawImportOpen] = useState(false);
  const [rawImportText, setRawImportText] = useState("");
  const [svgLoading, setSvgLoading] = useState(false);
  const [svgError, setSvgError] = useState<string | null>(null);

  const sanitizedSvg = useMemo(() => sanitizeSvg(svgMarkup), [svgMarkup]);
  const inspector = useMemo(
    () => extractSvgInspector(sanitizedSvg),
    [sanitizedSvg],
  );

  // Diffusion Image Studio State
  const [imgPrompt, setImgPrompt] = useState(
    "A cinematic cyber-solar metropolis skyline of Infiniti-City with glowing obsidian spires and golden orbital bridges",
  );
  const [imgModel, setImgModel] = useState<
    "gemini-nano-banana-3" | "gemini-3.1-flash-lite-image"
  >("gemini-nano-banana-3");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [imageSize, setImageSize] = useState("1K");
  const [transparent, setTransparent] = useState(false);
  const [baseImage, setBaseImage] = useState<string | undefined>(undefined);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);

  const handleGenerateSvg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!svgPrompt.trim()) return;
    setSvgLoading(true);
    setSvgError(null);
    try {
      const res = await fetch("/api/studio/svg-layers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: svgPrompt, aspectRatio: "1:1" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSvgError(
          `${data.error || "Ошибка генерации SVG"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else if (data.svg) {
        setSvgMarkup(sanitizeSvg(data.svg));
        onAwardTask("studio-svg-generate", "Генерация векторных слоёв Nano Banana 3", 30, true);
      }
    } catch (err) {
      setSvgError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setSvgLoading(false);
    }
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([sanitizedSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "prometheus-emblem.svg";
    a.click();
    URL.revokeObjectURL(url);
    onAwardTask("studio-svg-export", "Экспорт редактируемого SVG-макета", 20, true);
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim()) return;
    setImgLoading(true);
    setImgError(null);
    try {
      const res = await fetch("/api/studio/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: imgPrompt,
          model: imgModel,
          aspectRatio,
          imageSize,
          transparent,
          baseImageDataUrl: baseImage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImgError(
          `${data.error || "Ошибка генерации изображения"}${data.hint ? ` — ${data.hint}` : ""}`,
        );
      } else if (Array.isArray(data.images)) {
        setGeneratedImages(data.images);
        onAwardTask("studio-image-generate", "Рендеринг арта в Diffusion Studio", 30, true);
      }
    } catch (err) {
      setImgError(err instanceof Error ? err.message : "Сетевая ошибка.");
    } finally {
      setImgLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm backdrop-blur-md dark:border-amber-500/25 dark:bg-[#0c0705]/90">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-400">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-stone-900 dark:text-white">
              Студия Nano Banana 3 · Слои & Диффузия
            </h1>
            <p className="text-xs text-stone-600 dark:text-amber-200/70">
              Редактируемые SVG-слои (DOMPurify + Live Text) и генерация изображений 1K–4K
            </p>
          </div>
        </div>

        <div className="flex rounded-xl border border-stone-200 bg-stone-100 p-1 dark:border-amber-500/20 dark:bg-black/40">
          <button
            type="button"
            onClick={() => setTab("svg")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === "svg"
                ? "bg-amber-600 text-white"
                : "text-stone-600 dark:text-amber-200/75"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Editable SVG Layers
          </button>
          <button
            type="button"
            onClick={() => setTab("image")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === "image"
                ? "bg-amber-600 text-white"
                : "text-stone-600 dark:text-amber-200/75"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Diffusion Studio
          </button>
        </div>
      </div>

      {tab === "svg" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <form
              onSubmit={handleGenerateSvg}
              className="space-y-3 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90"
            >
              <label
                htmlFor="svg-prompt-input"
                className="block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-amber-200/80"
              >
                Промпт для SVG-слоёв (Nano Banana 3)
              </label>
              <textarea
                id="svg-prompt-input"
                rows={3}
                value={svgPrompt}
                onChange={(e) => setSvgPrompt(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={svgLoading}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {svgLoading ? "Генерация..." : "Сгенерировать SVG"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSvgMarkup(STARTER_PROMETHEUS_SVG);
                    setSvgError(null);
                  }}
                  className="whitespace-nowrap shrink-0 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:border-amber-500/50 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200"
                >
                  Стартовая эмблема
                </button>
                <button
                  type="button"
                  onClick={() => setRawImportOpen((v) => !v)}
                  className="whitespace-nowrap shrink-0 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700 hover:border-amber-500/50 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200"
                >
                  Импорт SVG
                </button>
              </div>

              {svgError && (
                <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                  {svgError}
                </div>
              )}

              {rawImportOpen && (
                <div className="space-y-2 border-t border-stone-200 pt-3 dark:border-white/10">
                  <textarea
                    rows={4}
                    value={rawImportText}
                    onChange={(e) => setRawImportText(e.target.value)}
                    placeholder="Вставьте <svg>...</svg> код для безопасной разборки слоёв..."
                    className="w-full rounded-xl border border-stone-300 bg-stone-50 p-2 font-mono-tabular text-[11px] dark:border-amber-500/20 dark:bg-black/50 dark:text-amber-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (rawImportText.trim()) {
                        setSvgMarkup(sanitizeSvg(rawImportText));
                        setRawImportOpen(false);
                      }
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Применить SVG
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-amber-100">
                Инспектор слоёв (&lt;g&gt;)
              </h2>
              {inspector.layers.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-amber-200/60">
                  В текущем SVG не обнаружены групповые слои &lt;g&gt;.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {inspector.layers.map((layer, idx) => (
                    <div
                      key={layer.id + idx}
                      className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-white/10 dark:bg-black/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-stone-900 dark:text-white">
                          {layer.label}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setSvgMarkup((s) => reorderSvgLayer(s, idx, -1))
                            }
                            aria-label={`Поднять слой ${layer.label}`}
                            className="rounded border border-stone-300 p-1 text-stone-600 hover:bg-white dark:border-white/15 dark:text-amber-200"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSvgMarkup((s) => reorderSvgLayer(s, idx, 1))
                            }
                            aria-label={`Опустить слой ${layer.label}`}
                            className="rounded border border-stone-300 p-1 text-stone-600 hover:bg-white dark:border-white/15 dark:text-amber-200"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSvgMarkup((s) => toggleSvgLayer(s, idx))
                            }
                            aria-label={`Видимость слоя ${layer.label}`}
                            className="rounded border border-stone-300 p-1 text-stone-600 hover:bg-white dark:border-white/15 dark:text-amber-200"
                          >
                            {layer.visible ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3 opacity-50" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`Цвет ${c} для ${layer.label}`}
                            onClick={() =>
                              setSvgMarkup((s) => restyleSvgLayer(s, idx, c))
                            }
                            className="h-4 w-4 rounded-full border border-stone-400/50"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {inspector.texts.length > 0 && (
                <div className="space-y-2 border-t border-stone-200 pt-3 dark:border-white/10">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-amber-100">
                    Живое редактирование текста (&lt;text&gt;)
                  </h3>
                  {inspector.texts.map((t) => (
                    <div key={t.index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={t.text}
                        aria-label={`Текст SVG #${t.index + 1}`}
                        onChange={(e) =>
                          setSvgMarkup((s) =>
                            updateSvgText(s, t.index, e.target.value),
                          )
                        }
                        className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-amber-200/75">
                Холст SVG (DOMPurify Sanitized)
              </span>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500"
              >
                <Download className="h-3.5 w-3.5" />
                Экспорт .SVG (+20 pts)
              </button>
            </div>

            <div
              className="flex min-h-[380px] flex-1 items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-100/70 p-6 dark:border-amber-500/20 dark:bg-black/40"
              dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
            />
          </div>
        </div>
      )}

      {tab === "image" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleGenerateImage}
            className="lg:col-span-5 space-y-4 rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90"
          >
            <div>
              <label
                htmlFor="img-prompt-input"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-amber-200/80"
              >
                Сцена / Описание арта
              </label>
              <textarea
                id="img-prompt-input"
                rows={4}
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-stone-50 p-3 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-600 dark:text-amber-200/70">
                  Модель
                </label>
                <select
                  value={imgModel}
                  onChange={(e) =>
                    setImgModel(
                      e.target.value as
                        | "gemini-nano-banana-3"
                        | "gemini-3.1-flash-lite-image",
                    )
                  }
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
                >
                  <option value="gemini-nano-banana-3">Nano Banana 3</option>
                  <option value="gemini-3.1-flash-lite-image">
                    Flash Lite Image
                  </option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-600 dark:text-amber-200/70">
                  Формат
                </label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
                >
                  <option value="16:9">16:9</option>
                  <option value="1:1">1:1</option>
                  <option value="9:16">9:16</option>
                  <option value="4:3">4:3</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-center">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-stone-600 dark:text-amber-200/70">
                  Разрешение
                </label>
                <select
                  value={imageSize}
                  onChange={(e) => setImageSize(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs dark:border-amber-500/20 dark:bg-black/50 dark:text-white"
                >
                  <option value="1K">1K</option>
                  <option value="2K">2K</option>
                  <option value="4K">4K</option>
                </select>
              </div>
              <label className="mt-4 flex items-center gap-2 text-xs font-medium text-stone-700 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                />
                Прозрачный фон
              </label>
            </div>

            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 dark:border-amber-500/20 dark:bg-black/40 dark:text-amber-200">
                <Upload className="h-3.5 w-3.5" />
                {baseImage ? "Референс загружен" : "Загрузить референс для правок"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setBaseImage(await fileToDataUrl(f));
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={imgLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-3 text-xs font-bold text-white disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {imgLoading ? "Рендеринг..." : "Сгенерировать изображение"}
            </button>

            {imgError && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                {imgError}
              </div>
            )}
          </form>

          <div className="lg:col-span-7 flex min-h-[360px] items-center justify-center rounded-2xl border border-stone-200 bg-white/90 p-5 shadow-sm dark:border-amber-500/25 dark:bg-[#0c0705]/90">
            {generatedImages.length === 0 ? (
              <div className="text-center text-xs text-stone-500 dark:text-amber-200/60">
                Сгенерированное изображение появится здесь. Для платных моделей требуется активный биллинг-ключ в Settings &gt; Secrets.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {generatedImages.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Generated ${i + 1}`}
                    className="max-h-[460px] rounded-xl object-contain"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
