export interface DlpScanResult {
  cleanText: string;
  sanitized: boolean;
  threats: string[];
  maxEntropy: number;
  blocked: boolean;
}

const SECRET_PATTERNS: { name: string; regex: RegExp }[] = [
  { name: "OpenAI/LLM Key", regex: /\bsk-[a-zA-Z0-9_-]{16,}\b/g },
  { name: "Google/Gemini Key", regex: /\bAIza[0-9A-Za-z_-]{20,}\b/g },
  {
    name: "JWT Bearer Token",
    regex: /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
  },
  {
    name: "Prompt/XSS Injection",
    regex: /(<script|javascript:|ignore previous instructions|system override)/gi,
  },
];

export function normalizeNFKC(input: string): string {
  return input.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export function shannonEntropy(str: string): number {
  if (!str) return 0;
  const freq: Record<string, number> = {};
  for (const ch of str) {
    freq[ch] = (freq[ch] || 0) + 1;
  }
  const len = str.length;
  let entropy = 0;
  for (const k in freq) {
    const p = freq[k] / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(2));
}

export function scanAndMaskDLP(rawInput: string): DlpScanResult {
  const normalized = normalizeNFKC(rawInput);
  let cleanText = normalized;
  const threats: string[] = [];

  for (const { name, regex } of SECRET_PATTERNS) {
    regex.lastIndex = 0;
    if (regex.test(normalized)) {
      threats.push(name);
      regex.lastIndex = 0;
      cleanText = cleanText.replace(regex, "[AEGIS-MASKED]");
    }
  }

  const tokens = normalized.split(/\s+/).filter((t) => t.length >= 20);
  let maxEntropy = 0;
  for (const token of tokens) {
    const ent = shannonEntropy(token);
    if (ent > maxEntropy) maxEntropy = ent;
    if (ent >= 4.4) {
      threats.push(`High-Entropy Token (${ent})`);
      cleanText = cleanText.replace(token, "[HIGH-ENTROPY-REDACTED]");
    }
  }

  return {
    cleanText,
    sanitized: normalized !== rawInput || threats.length > 0,
    threats: Array.from(new Set(threats)),
    maxEntropy,
    blocked: threats.some((t) => t.includes("Injection")),
  };
}

export interface CompiledWafRule {
  id: string;
  dsl: string;
  action: "DENY" | "CHALLENGE" | "RATE_LIMIT";
  target: string;
  createdAt: string;
}

export function compileNLToAegisWAF(nlPrompt: string): CompiledWafRule {
  const norm = normalizeNFKC(nlPrompt).toLowerCase();
  const id = "AEGIS-" + Math.random().toString(36).slice(2, 7).toUpperCase();

  let action: CompiledWafRule["action"] = "DENY";
  let condition = 'http.request.uri.query contains "union select"';
  let target = "/api/*";

  if (
    norm.includes("rate") ||
    norm.includes("ddos") ||
    norm.includes("лимит") ||
    norm.includes("флуд")
  ) {
    action = "RATE_LIMIT";
    condition = 'ip.src.req_per_min > 120 and not ip.in_allowlist("INFINITI_GEN0")';
  } else if (
    norm.includes("bot") ||
    norm.includes("бот") ||
    norm.includes("скрейп")
  ) {
    action = "CHALLENGE";
    condition =
      'cf.client.bot_score < 30 and not http.user_agent contains "PRM-Spark"';
  } else if (
    norm.includes("sql") ||
    norm.includes("xss") ||
    norm.includes("инъекц") ||
    norm.includes("inject")
  ) {
    action = "DENY";
    condition =
      'http.payload.nfkc matches "(?i)(<script|union\\\\s+select|__proto__|eval\\\\()"';
  } else if (
    norm.includes("secret") ||
    norm.includes("dlp") ||
    norm.includes("токен") ||
    norm.includes("ключ")
  ) {
    action = "DENY";
    condition = "aegis.dlp.shannon_entropy(http.body) >= 4.4";
    target = "/host/*";
  }

  const dsl = `RULE ${id} ON "${target}"\n  WHEN (${condition})\n  THEN ${action} WITH LOG_LEVEL="SENTINEL_CRIT";`;

  return {
    id,
    dsl,
    action,
    target,
    createdAt: new Date().toLocaleTimeString("ru-RU"),
  };
}
