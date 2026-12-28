"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Speech to text for quick capture and the daily check-in.
 *
 * Two engines, picked automatically:
 *   - "browser": the Web Speech API (Chrome, Edge, Safari). Live, free, no key.
 *   - "whisper": record with MediaRecorder, upload to the private voice-notes
 *     bucket and transcribe through /api/ai/transcribe, which uses the
 *     workspace's AI provider (OpenAI Whisper, Groq, ...). Works in Firefox.
 *
 * System-wide dictation tools (Wispr Flow, OpenWhispr, macOS Dictation) need
 * no integration at all: they type into the same text box.
 */

type Engine = "browser" | "whisper";
export type DictationState = "idle" | "listening" | "transcribing";

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useDictation({
  onFinal,
  onError,
}: {
  /** Called with the full transcript once listening stops. */
  onFinal: (text: string) => void;
  onError?: (message: string) => void;
}) {
  const [state, setState] = useState<DictationState>("idle");
  const [interim, setInterim] = useState("");
  const [engine, setEngine] = useState<Engine | null>(null);

  const recognition = useRef<SpeechRecognitionLike | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const finalText = useRef("");
  const callbacks = useRef({ onFinal, onError });
  useEffect(() => {
    callbacks.current = { onFinal, onError };
  });

  useEffect(() => {
    const supported = getRecognitionCtor()
      ? "browser"
      : typeof window !== "undefined" && "MediaRecorder" in window
        ? "whisper"
        : null;
    // Feature detection has to wait for the browser; there is no server value.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEngine(supported);
  }, []);

  const finish = useCallback((text: string) => {
    setInterim("");
    setState("idle");
    const clean = text.trim();
    if (clean) callbacks.current.onFinal(clean);
  }, []);

  const startBrowser = useCallback(() => {
    const Ctor = getRecognitionCtor()!;
    const rec = new Ctor();
    rec.lang = navigator.language || "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    finalText.current = "";
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText.current += `${r[0].transcript} `;
        else live += r[0].transcript;
      }
      setInterim(`${finalText.current}${live}`);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted" && e.error !== "no-speech") {
        callbacks.current.onError?.(
          e.error === "not-allowed" ? "Microphone access was blocked." : `Speech recognition failed (${e.error}).`
        );
      }
    };
    rec.onend = () => finish(finalText.current);
    recognition.current = rec;
    rec.start();
    setState("listening");
  }, [finish]);

  const startWhisper = useCallback(async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      callbacks.current.onError?.("Microphone access was blocked.");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      setState("transcribing");
      try {
        const audio = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        const db = createClient();
        const {
          data: { user },
        } = await db.auth.getUser();
        if (!user) throw new Error("Sign in to use voice capture.");
        const ext = audio.type.includes("ogg") ? "ogg" : "webm";
        const path = `${user.id}/dictation-${crypto.randomUUID()}.${ext}`;
        const { error } = await db.storage.from("voice-notes").upload(path, audio, { contentType: audio.type });
        if (error) throw error;
        const res = await fetch("/api/ai/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storage_path: path }),
        });
        const json = (await res.json().catch(() => ({}))) as { transcript?: string | null; error?: string };
        // The clip was only needed for transcription.
        void db.storage.from("voice-notes").remove([path]);
        if (!res.ok || !json.transcript) {
          throw new Error(json.error ?? "Transcription isn't set up. Add an AI provider in Settings → AI.");
        }
        finish(json.transcript);
      } catch (err) {
        setState("idle");
        callbacks.current.onError?.((err as Error).message);
      }
    };
    recorder.current = rec;
    rec.start();
    setState("listening");
  }, [finish]);

  const start = useCallback(() => {
    if (state !== "idle") return;
    if (engine === "browser") startBrowser();
    else if (engine === "whisper") void startWhisper();
    else callbacks.current.onError?.("This browser can't record audio.");
  }, [engine, state, startBrowser, startWhisper]);

  const stop = useCallback(() => {
    recognition.current?.stop();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  useEffect(() => () => {
    recognition.current?.stop();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  return { state, interim, engine, supported: engine !== null, start, stop, toggle: state === "idle" ? start : stop };
}
