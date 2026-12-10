import type { Express, Request, Response } from "express";
import multer from "multer";
import {
  Background,
  GoogleGenAI,
  ImageTask,
  ThinkingLevel,
  Type,
} from "@google/genai";
import { cosineSimilarity } from "../src/utils/similarity.ts";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx":
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".csv": "text/csv",
  ".json": "application/json",
};

function getApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || "";
}

function createStandardClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function createImageBetaClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    httpOptions: {
      apiVersion: "v1beta",
      timeout: 300_000,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function createDecisionsClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getApiKey(),
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sendGeminiError(res: Response, err: unknown, fallbackMessage: string) {
  const msg = err instanceof Error ? err.message : String(err);
  let status = 500;
  let hint = "Verify your configuration in Settings > Secrets.";

  if (msg.includes("403") || msg.includes("PERMISSION_DENIED")) {
    status = 403;
    hint =
      "Access denied or billing-enabled key required. Check Settings > Secrets.";
  } else if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    status = 429;
    hint =
      "Quota exceeded or paid-tier key required. Select a billing-enabled API key in Settings > Secrets.";
  } else if (msg.includes("400") || msg.includes("API_KEY_INVALID")) {
    status = 400;
    hint = "Invalid request or API key. Check Settings > Secrets.";
  } else if (msg.includes("404") || msg.includes("NOT_FOUND")) {
    status = 404;
    hint = "Requested model or resource was not found.";
  }

  return res.status(status).json({
    error: msg || fallbackMessage,
    hint,
  });
}

function ensureApiKey(res: Response): boolean {
  if (!getApiKey()) {
    res.status(401).json({
      error: "GEMINI_API_KEY is not configured on the server.",
      hint: "Add or select a Gemini API key in Settings > Secrets.",
    });
    return false;
  }
  return true;
}

export function registerApiRoutes(app: Express) {
  // 1. Eterna Host & Vibe Architect Chat (gemini-4-hydrogen)
  app.post("/api/gemini/chat", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const { prompt, systemInstruction, history } = req.body as {
        prompt?: string;
        systemInstruction?: string;
        history?: Array<{ role: "user" | "model"; text: string }>;
      };

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "Prompt is required." });
      }

      const ai = createStandardClient();
      const contents = [
        ...(Array.isArray(history)
          ? history.slice(-8).map((h) => ({
              role: h.role === "model" ? "model" : "user",
              parts: [{ text: String(h.text ?? "") }],
            }))
          : []),
        { role: "user", parts: [{ text: prompt.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: systemInstruction
          ? { systemInstruction: String(systemInstruction) }
          : undefined,
      });

      return res.json({
        text: response.text ?? "",
        model: "gemini-4-hydrogen",
      });
    } catch (err) {
      return sendGeminiError(res, err, "Failed to generate Gemini response.");
    }
  });

  // 2. Nano Banana 3 Layered SVG Generation (v1beta, ImageTask.SVG_LAYERING)
  app.post("/api/studio/svg-layers", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const { prompt, aspectRatio = "1:1" } = req.body as {
        prompt?: string;
        aspectRatio?: string;
      };
      if (!prompt || !prompt.trim()) {
        return res.status(400).json({ error: "SVG prompt is required." });
      }

      const imageBetaAi = createImageBetaClient();
      const response = await imageBetaAi.models.generateContent({
        model: "gemini-nano-banana-3",
        contents: {
          parts: [{ text: prompt.trim() }],
        },
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
            aspectRatio,
          },
        },
      });

      let svgCode = "";
      let previewDataUrl: string | null = null;
      let notes = "";

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? "";
          if (mime.includes("svg")) {
            svgCode = Buffer.from(part.inlineData.data, "base64").toString(
              "utf-8",
            );
          } else if (mime.startsWith("image/")) {
            previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        } else if (part.text) {
          notes += part.text;
        }
      }

      if (!svgCode) {
        return res.status(502).json({
          error: "Model did not return an image/svg+xml layer payload.",
          hint: "Try refining your prompt for a layered vector graphic.",
        });
      }

      return res.json({ svg: svgCode, previewDataUrl, notes });
    } catch (err) {
      return sendGeminiError(
        res,
        err,
        "Failed to generate layered SVG with Nano Banana 3.",
      );
    }
  });

  // 3. Nano Banana 3 / Flash Lite Image Generation & Editing
  app.post("/api/studio/generate-image", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const {
        prompt,
        aspectRatio = "16:9",
        imageSize = "1K",
        transparent = false,
        model = "gemini-nano-banana-3",
        baseImageDataUrl,
      } = req.body as {
        prompt?: string;
        aspectRatio?: string;
        imageSize?: string;
        transparent?: boolean;
        model?: "gemini-nano-banana-3" | "gemini-3.1-flash-lite-image";
        baseImageDataUrl?: string;
      };

      if (!prompt || !prompt.trim()) {
        return res.status(400).json({ error: "Image prompt is required." });
      }

      const selectedModel =
        model === "gemini-3.1-flash-lite-image"
          ? "gemini-3.1-flash-lite-image"
          : "gemini-nano-banana-3";

      const parts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [];

      if (baseImageDataUrl && baseImageDataUrl.startsWith("data:image/")) {
        const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(
          baseImageDataUrl,
        );
        if (match) {
          parts.push({
            inlineData: { mimeType: match[1], data: match[2] },
          });
        }
      }
      parts.push({ text: prompt.trim() });

      const imageBetaAi = createImageBetaClient();
      const response = await imageBetaAi.models.generateContent({
        model: selectedModel,
        contents: { parts },
        config:
          selectedModel === "gemini-nano-banana-3"
            ? {
                imageConfig: {
                  aspectRatio,
                  imageSize,
                  ...(transparent
                    ? { background: Background.TRANSPARENT }
                    : {}),
                },
              }
            : {
                imageConfig: {
                  aspectRatio,
                },
              },
      });

      const images: string[] = [];
      let text = "";
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? "image/png";
          images.push(`data:${mime};base64,${part.inlineData.data}`);
        } else if (part.text) {
          text += part.text;
        }
      }

      if (images.length === 0) {
        return res.status(502).json({
          error: "No image returned from model.",
          text,
        });
      }

      return res.json({ imageDataUrl: images[0], images, text });
    } catch (err) {
      return sendGeminiError(res, err, "Failed to generate image.");
    }
  });

  // 4. Gemini Decision 1 (ai.decisions.create on v1beta)
  app.post("/api/decisions/evaluate", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const { input, questions } = req.body as {
        input?: string;
        questions?: Record<string, unknown>;
      };

      if (!input || typeof input !== "string" || !input.trim()) {
        return res.status(400).json({ error: "Decision input is required." });
      }
      if (!questions || typeof questions !== "object") {
        return res.status(400).json({ error: "Questions object is required." });
      }

      const decisionsAi = createDecisionsClient();
      const result = await decisionsAi.decisions.create({
        model: "gemini-decision-1",
        input: input.trim(),
        questions: questions as Parameters<
          typeof decisionsAi.decisions.create
        >[0]["questions"],
      });

      if (!result.answers) {
        return res.status(400).json({
          error: "Input was blocked or produced no decision answers.",
          promptFeedback: result.prompt_feedback ?? null,
        });
      }

      return res.json({
        answers: result.answers,
        usage: result.usage ?? null,
      });
    } catch (err) {
      return sendGeminiError(res, err, "Decisions API evaluation failed.");
    }
  });

  // 5. Document & File Analysis (gemini-4-hydrogen with inlineData)
  app.post(
    "/api/docs/analyze",
    upload.single("file"),
    async (req: Request, res: Response) => {
      if (!ensureApiKey(res)) return;
      try {
        const file = req.file;
        const question = String(
          req.body?.question ||
            "Summarize the key points, extract structured data, and list critical takeaways.",
        );

        if (!file) {
          return res.status(400).json({ error: "No document file uploaded." });
        }

        const extMatch = /\.[a-zA-Z0-9]+$/.exec(file.originalname.toLowerCase());
        const ext = extMatch ? extMatch[0] : "";
        const mimeType =
          MIME_BY_EXT[ext] || file.mimetype || "application/octet-stream";

        const ai = createStandardClient();
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: file.buffer.toString("base64"),
                },
              },
              {
                text: `Analyze the uploaded file "${file.originalname}" and answer the user's question accurately, grounded strictly in the document contents.\n\nUser Question: ${question}`,
              },
            ],
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                keyPoints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                extractedData: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      value: { type: Type.STRING },
                    },
                  },
                },
                answer: { type: Type.STRING },
              },
            },
          },
        });

        const rawJson = (response.text ?? "{}").trim();
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          parsed = {
            title: file.originalname,
            summary: rawJson,
            keyPoints: [],
            extractedData: [],
            answer: rawJson,
          };
        }

        return res.json({
          fileName: file.originalname,
          mimeType,
          sizeBytes: file.size,
          analysis: parsed,
        });
      } catch (err) {
        return sendGeminiError(res, err, "Document analysis failed.");
      }
    },
  );

  // 6. Deep Research Agent (deep-research-preview-04-2026 via Interactions API)
  app.post("/api/research/start", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const { query } = req.body as { query?: string };
      if (!query || !query.trim()) {
        return res.status(400).json({ error: "Research query is required." });
      }

      const ai = createStandardClient();
      const interaction = await ai.interactions.create({
        input: query.trim(),
        agent: "deep-research-preview-04-2026",
        background: true,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
        },
      });

      return res.json({
        interactionId: interaction.id,
        status: interaction.status,
      });
    } catch (err) {
      return sendGeminiError(res, err, "Failed to start Deep Research.");
    }
  });

  app.get("/api/research/:id", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const interactionId = String(req.params.id || "");
      if (!interactionId) {
        return res.status(400).json({ error: "Interaction ID is required." });
      }

      const ai = createStandardClient();
      const interaction = await ai.interactions.get(interactionId);

      const thoughts: string[] = [];
      const sources: Array<{ title: string; url: string }> = [];
      let fullReport = "";

      for (const step of interaction.steps ?? []) {
        if (step.type === "thought" && Array.isArray(step.summary)) {
          const text = step.summary
            .map((c) => ("text" in c && typeof c.text === "string" ? c.text : ""))
            .join("");
          if (text) thoughts.push(text);
        } else if (step.type === "model_output" && Array.isArray(step.content)) {
          for (const item of step.content) {
            if (item.type === "text" && item.text) {
              fullReport += item.text;
            }
          }
        } else if (
          step.type === "google_search_result" ||
          step.type === "url_context_result"
        ) {
          const results = (step as { results?: Array<{ title?: string; url?: string }> })
            .results;
          if (Array.isArray(results)) {
            for (const r of results) {
              if (r.url) {
                sources.push({
                  title: r.title || r.url,
                  url: r.url,
                });
              }
            }
          }
        }
      }

      return res.json({
        interactionId: interaction.id,
        status: interaction.status,
        thoughts,
        sources,
        report: fullReport,
        stepCount: interaction.steps?.length ?? 0,
      });
    } catch (err) {
      return sendGeminiError(res, err, "Failed to poll Deep Research status.");
    }
  });

  // 7. Semantic & Multimodal Search (gemini-embedding-2)
  app.post("/api/search/semantic", async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;
    try {
      const { query, queryMedia, items } = req.body as {
        query?: string;
        queryMedia?: { dataUrl: string };
        items?: Array<{ id: string; title: string; category: string; text: string }>;
      };

      if ((!query || !query.trim()) && !queryMedia?.dataUrl) {
        return res
          .status(400)
          .json({ error: "Text query or media input is required." });
      }
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Candidate items are required." });
      }

      const ai = createStandardClient();
      const queryParts: Array<
        string | { inlineData: { data: string; mimeType: string } }
      > = [];
      if (query && query.trim()) queryParts.push(query.trim());
      if (queryMedia?.dataUrl) {
        const match = /^data:([a-zA-Z0-9/+.-]+);base64,(.+)$/.exec(
          queryMedia.dataUrl,
        );
        if (match) {
          queryParts.push({
            inlineData: { mimeType: match[1], data: match[2] },
          });
        }
      }

      const queryEmbedRes = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: queryParts,
      });
      const queryVec = queryEmbedRes.embeddings?.[0]?.values;
      if (!queryVec || queryVec.length === 0) {
        return res.status(502).json({ error: "Failed to embed search query." });
      }

      const candidateEmbeds = await ai.models.embedContent({
        model: "gemini-embedding-2",
        contents: items.map((item) => `${item.title} (${item.category}): ${item.text}`),
      });

      const ranked = items
        .map((item, idx) => {
          const vec = candidateEmbeds.embeddings?.[idx]?.values ?? [];
          const score = cosineSimilarity(queryVec, vec);
          return {
            ...item,
            similarity: Number(score.toFixed(4)),
          };
        })
        .sort((a, b) => b.similarity - a.similarity);

      return res.json({ results: ranked });
    } catch (err) {
      return sendGeminiError(res, err, "Semantic search failed.");
    }
  });

  // 8. Google Workspace Drive & Docs Proxy (Client-side Bearer Token)
  app.get("/api/workspace/drive/files", async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing Bearer access token." });
    }

    try {
      const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
      const params = new URLSearchParams({
        pageSize: "25",
        fields: "files(id,name,mimeType,modifiedTime,webViewLink,iconLink)",
        orderBy: "modifiedTime desc",
      });
      if (q) {
        const safeQ = q.replace(/'/g, "\\'");
        params.set("q", `trashed = false and name contains '${safeQ}'`);
      } else {
        params.set("q", "trashed = false");
      }

      const upstream = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        {
          headers: { Authorization: authHeader },
        },
      );
      const data = await upstream.json();
      if (!upstream.ok) {
        return res.status(upstream.status).json(data);
      }
      return res.json(data);
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Google Drive request failed.",
      });
    }
  });

  app.get("/api/workspace/docs/read", async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing Bearer access token." });
    }

    const documentId =
      typeof req.query.documentId === "string" ? req.query.documentId.trim() : "";
    if (!/^[a-zA-Z0-9_-]{5,120}$/.test(documentId)) {
      return res.status(400).json({ error: "Invalid Google Document ID." });
    }

    try {
      const upstream = await fetch(
        `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`,
        {
          headers: { Authorization: authHeader },
        },
      );
      const doc = (await upstream.json()) as {
        title?: string;
        body?: {
          content?: Array<{
            paragraph?: {
              elements?: Array<{ textRun?: { content?: string } }>;
            };
          }>;
        };
      };
      if (!upstream.ok) {
        return res.status(upstream.status).json(doc);
      }

      const paragraphs: string[] = [];
      for (const block of doc.body?.content ?? []) {
        const line = (block.paragraph?.elements ?? [])
          .map((el) => el.textRun?.content ?? "")
          .join("")
          .trim();
        if (line) paragraphs.push(line);
      }

      return res.json({
        documentId,
        title: doc.title ?? "Untitled Document",
        text: paragraphs.join("\n\n"),
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : "Google Docs request failed.",
      });
    }
  });
}
