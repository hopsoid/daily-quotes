"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Headphones } from "lucide-react";

const PILL =
  "flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 font-sans text-sm text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:pointer-events-none";

/** SSR renders unsupported (false); hydration reveals real support. */
const subscribeNoop = () => () => undefined;
const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

function pickVoice(
  voices: SpeechSynthesisVoice[],
  voiceName: string | null | undefined,
  language: string,
): SpeechSynthesisVoice | null {
  if (voiceName) {
    const byName = voices.find((v) => v.name === voiceName);
    if (byName) return byName;
  }
  const base = language.split("-")[0];
  return (
    voices.find((v) => v.lang === language) ??
    voices.find((v) => v.lang.startsWith(`${base}-`)) ??
    voices.find((v) => v.lang.startsWith(base)) ??
    null
  );
}

/**
 * Audio readout via the Web Speech API (PRD §3C) using the admin-configured
 * BCP-47 language tag and optional voice name. Click toggles speech; the
 * button is hidden entirely when the browser lacks speechSynthesis.
 */
export function TtsButton({
  text,
  language,
  voiceName,
}: {
  text: string;
  language: string;
  voiceName: string | null;
}) {
  const supported = useSyncExternalStore(subscribeNoop, ttsSupported, () => false);
  const [speaking, setSpeaking] = useState(false);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  // Chrome GCs unreferenced utterances mid-speech, silently — hold a ref.
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Voice list loads asynchronously in most engines — keep a live cache.
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const sync = () => {
      voicesRef.current = synth.getVoices();
    };
    sync();
    synth.addEventListener("voiceschanged", sync);
    return () => {
      synth.removeEventListener("voiceschanged", sync);
      synth.cancel(); // stop speaking if the quote swaps or the pill unmounts
    };
  }, [supported]);

  if (!supported) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    const voice = pickVoice(voicesRef.current, voiceName, language);
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      setSpeaking(false);
      utteranceRef.current = null;
    };
    utterance.onerror = () => {
      setSpeaking(false);
      utteranceRef.current = null;
    };
    utteranceRef.current = utterance;
    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={speaking ? "Stop reading aloud" : "Read quote aloud"}
      className={`${PILL} ${speaking ? "bg-white/20" : ""}`}
    >
      <Headphones className={`h-4 w-4 ${speaking ? "animate-pulse" : ""}`} />
      {speaking ? "Stop" : "Listen"}
    </button>
  );
}
