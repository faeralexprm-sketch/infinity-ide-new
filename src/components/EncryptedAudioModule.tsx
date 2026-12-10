import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Lock, Send, Shield } from "lucide-react";

interface EncryptedAudioModuleProps {
  onSendTranscript: (text: string) => void;
}

interface EncryptedPacket {
  id: string;
  sizeBytes: number;
  ivHex: string;
  timestamp: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const EncryptedAudioModule: React.FC<EncryptedAudioModuleProps> = ({
  onSendTranscript,
}) => {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [packets, setPackets] = useState<EncryptedPacket[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const keyRef = useRef<CryptoKey | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const speechRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        speechRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const ensureAesKey = async (): Promise<CryptoKey> => {
    if (keyRef.current) return keyRef.current;
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    keyRef.current = key;
    return key;
  };

  const encryptChunk = async (blob: Blob) => {
    if (!crypto?.subtle) return;
    const key = await ensureAesKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const buf = await blob.arrayBuffer();
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      buf,
    );
    const ivHex = Array.from(iv.slice(0, 4))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    setPackets((prev) =>
      [
        {
          id: "PKT-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
          sizeBytes: encrypted.byteLength,
          ivHex,
          timestamp: new Date().toLocaleTimeString("ru-RU"),
        },
        ...prev,
      ].slice(0, 6),
    );
  };

  const startCapture = async () => {
    setErrorMsg(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMsg("Микрофон недоступен в текущей среде браузера.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          void encryptChunk(e.data);
        }
      };
      recorder.start(2500);
      recorderRef.current = recorder;

      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechCtor) {
        const sr = new SpeechCtor();
        sr.lang = "ru-RU";
        sr.continuous = true;
        sr.interimResults = true;
        sr.onresult = (ev) => {
          let combined = "";
          for (let i = 0; i < ev.results.length; i++) {
            combined += ev.results[i][0].transcript + " ";
          }
          setTranscript(combined.trim());
        };
        sr.onerror = () => {};
        sr.start();
        speechRef.current = sr;
      }

      setRecording(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Доступ к микрофону отклонён: ${err.message}`
          : "Не удалось активировать аудио-поток.",
      );
    }
  };

  const stopCapture = () => {
    try {
      recorderRef.current?.stop();
    } catch {
      // ignore
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    try {
      speechRef.current?.stop();
    } catch {
      // ignore
    }
    setRecording(false);
  };

  const handleDispatch = () => {
    const clean = transcript.trim();
    if (!clean) return;
    onSendTranscript(clean);
    setTranscript("");
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/90 p-4 shadow-sm dark:border-amber-500/20 dark:bg-[#0c0705]/90">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-800 dark:text-amber-100">
            AES-GCM 256 Audio Bridge
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {!recording ? (
            <button
              type="button"
              onClick={startCapture}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
            >
              <Mic className="h-3.5 w-3.5" />
              Запись голоса
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCapture}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              <Square className="h-3.5 w-3.5" />
              Остановить
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Диктовка или ввод команды для Хоста Этерны..."
          aria-label="Голосовой транскрипт"
          className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 focus:border-amber-500 focus:outline-none dark:border-amber-500/20 dark:bg-black/50 dark:text-amber-100"
        />
        <button
          type="button"
          onClick={handleDispatch}
          disabled={!transcript.trim()}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40 dark:bg-amber-600 dark:hover:bg-amber-500"
        >
          <Send className="h-3.5 w-3.5" />
          Отправить в Хост
        </button>
      </div>

      {packets.length > 0 && (
        <div className="space-y-1 rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-[11px] dark:border-amber-500/15 dark:bg-black/40">
          <div className="flex items-center gap-1.5 font-semibold text-stone-600 dark:text-amber-300">
            <Shield className="h-3 w-3" />
            Зашифрованные аудио-пакеты (Web Crypto AES-GCM):
          </div>
          {packets.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between font-mono-tabular text-stone-600 dark:text-amber-200/75"
            >
              <span>
                {p.id} · IV:{p.ivHex}…
              </span>
              <span>
                {p.sizeBytes} B · {p.timestamp}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
