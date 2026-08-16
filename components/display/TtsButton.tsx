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
 * Some engines (notably Chrome on macOS) return an empty voice list until
 * their speech subsystem warms up, and speak() then silently no-ops. Wait
 * briefly for voices — but only when the list is empty, so the normal path
 * stays synchronous inside the click gesture (Safari requires that).
 */
function waitForVoices(synth: SpeechSynthesis): Promise<void> {
  if (synth.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      resolve();
    };
    synth.addEventListener("voiceschanged", done);
    setTimeout(done, 1_000);
  });
}

/**
 * Audio readout via the Web Speech API (PRD §3C) using the admin-configured
 * BCP-47 language tag and optional voice name. Click toggles speech; the
 * button is hidden entirely when the browser lacks speechSynthesis. Speech
 * failures surface as an inline message instead of dying silently.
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
  const [error, setError] = useState<string | null>(null);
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
    void (async () => {
      const synth = window.speechSynthesis;

      if (synth.speaking || synth.pending) {
        synth.cancel();
        setSpeaking(false);
        return;
      }

      setError(null);
      await waitForVoices(synth);
      voicesRef.current = synth.getVoices();

      const voice = pickVoice(voicesRef.current, voiceName, language);
      if (!voice && voicesRef.current.length === 0) {
        setError("No voices available in this browser");
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      // Prefer the concrete voice's own lang tag so engines don't reject a
      // mismatch between utterance.lang and the chosen voice.
      utterance.lang = voice?.lang ?? language;
      if (voice) utterance.voice = voice;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => {
        setSpeaking(false);
        utteranceRef.current = null;
      };
      utterance.onerror = (event) => {
        setSpeaking(false);
        utteranceRef.current = null;
        setError(
          event.error === "not-allowed"
            ? "Speech blocked by the browser"
            : "Speech unavailable",
        );
      };
      utteranceRef.current = utterance;
      // Note: no cancel() before speak() — cancelling while idle races the
      // engine in Chrome and the utterance never plays.
      synth.speak(utterance);
      setSpeaking(true); // optimistic; onstart confirms
    })();
  };

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-label={speaking ? "Stop reading aloud" : "Read quote aloud"}
        className={`${PILL} ${speaking ? "bg-white/20" : ""}`}
      >
        <Headphones className={`h-4 w-4 ${speaking ? "animate-pulse" : ""}`} />
        {speaking ? "Stop" : "Listen"}
      </button>
      {error && (
        <span
          role="alert"
          className="rounded-full border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-xs text-rose-200"
        >
          {error}
        </span>
      )}
    </>
  );
}
