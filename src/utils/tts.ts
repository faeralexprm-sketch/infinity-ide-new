export interface SpeakOptions {
  voice?: string;
  gender?: "female" | "male" | "neutral";
  onStart?: () => void;
  onEnd?: () => void;
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speak(text: string, opts: SpeakOptions = {}): void {
  if (!text || typeof window === "undefined") return;
  stopSpeaking();

  if (!("speechSynthesis" in window)) {
    opts.onEnd?.();
    return;
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const ruVoices = voices.filter((v) => /ru/i.test(v.lang));
    const pool = ruVoices.length > 0 ? ruVoices : voices;

    const femPattern = /(female|женск|milena|katya|alena|google русский)/i;
    const malPattern = /(male|мужск|yuri|pavel)/i;

    const chosen = pool.find((v) =>
      opts.gender === "male" ? malPattern.test(v.name) : femPattern.test(v.name),
    );
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    } else {
      utterance.lang = "ru-RU";
    }

    utterance.pitch =
      opts.gender === "male" ? 0.9 : opts.gender === "female" ? 1.08 : 1.0;
    utterance.onstart = () => opts.onStart?.();
    utterance.onend = () => opts.onEnd?.();
    utterance.onerror = () => opts.onEnd?.();

    window.speechSynthesis.speak(utterance);
  } catch {
    opts.onEnd?.();
  }
}
