"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Headphones } from "lucide-react";

const PILL =
  "flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 font-sans text-sm text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:pointer-events-none";

/** SSR renders unsupported (false); hydration reveals real support. */
const subscribeNoop = () => () => undefined;
const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

/**
 * An utterance that ends faster than this didn't really speak. macOS lists
 * on-demand/novelty voices (e.g. "Daniel (French (France))") that enumerate
 * with localService=true yet synthesize pure silence — start→end lands in
 * the tens-to-hundreds of ms even for full sentences, while real speech
 * never runs faster than roughly 60ms per character. 25ms/char (floored and
 * capped) splits the two populations with a wide margin on both sides.
 */
function silentEndThresholdMs(textLength: number): number {
  return Math.min(2_000, Math.max(500, textLength * 25));
}

/**
 * Ordered voice candidates: the admin-pinned voice first, then exact-lang
 * matches with stock (non-parenthesized) names before novelty variants,
 * then any base-language voice.
 */
function voiceCandidates(
  voices: SpeechSynthesisVoice[],
  voiceName: string | null | undefined,
  language: string,
): SpeechSynthesisVoice[] {
  const out: SpeechSynthesisVoice[] = [];
  const seen = new Set<string>();
  const push = (voice: SpeechSynthesisVoice | undefined | null) => {
    if (voice && !seen.has(voice.name)) {
      seen.add(voice.name);
      out.push(voice);
    }
  };

  if (voiceName) push(voices.find((v) => v.name === voiceName));

  const base = language.split("-")[0];
  const exact = voices.filter((v) => v.lang === language);
  exact
    .slice()
    .sort((a, b) => Number(/\(/.test(a.name)) - Number(/\(/.test(b.name)))
    .forEach(push);
  voices.filter((v) => v.lang.startsWith(`${base}-`) || v.lang.startsWith(base)).forEach(push);
  return out;
}

/**
 * Some engines (notably Chrome on macOS) return an empty voice list until
 * their speech subsystem warms up, and speak() then silently no-ops. Wait
 * briefly for voices — but only when the list is empty, so the normal path
 * stays synchronous inside the click gesture.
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
 * BCP-47 language tag and optional voice name. Voices that enumerate but
 * synthesize silence (common for on-demand macOS variants) are detected by
 * their near-instant end event and skipped automatically.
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
  // Bumped when the user stops playback; in-flight trials check it.
  const stopEpochRef = useRef(0);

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

  /** Speak once; resolves with the measured duration (0 when it never started). */
  const attempt = (synth: SpeechSynthesis, voice: SpeechSynthesisVoice | null) =>
    new Promise<{ durationMs: number; error?: string }>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      // Prefer the concrete voice's own lang tag so engines don't reject a
      // mismatch between utterance.lang and the chosen voice.
      utterance.lang = voice?.lang ?? language;
      if (voice) utterance.voice = voice;
      let startAt: number | null = null;
      utterance.onstart = () => {
        startAt = performance.now();
        setSpeaking(true);
      };
      utterance.onend = () => {
        utteranceRef.current = null;
        resolve({ durationMs: startAt === null ? 0 : performance.now() - startAt });
      };
      utterance.onerror = (event) => {
        utteranceRef.current = null;
        resolve({ durationMs: 0, error: event.error });
      };
      utteranceRef.current = utterance;
      synth.cancel();
      // Chrome races a same-tick speak() after cancel() — defer one tick.
      setTimeout(() => synth.speak(utterance), 30);
    });

  const stop = () => {
    stopEpochRef.current += 1;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const toggle = () => {
    void (async () => {
      const synth = window.speechSynthesis;
      if (speaking || synth.speaking || synth.pending) {
        stop();
        return;
      }

      setError(null);
      const epoch = ++stopEpochRef.current;
      await waitForVoices(synth);
      voicesRef.current = synth.getVoices();

      const candidates = voiceCandidates(voicesRef.current, voiceName, language);
      if (candidates.length === 0) {
        setError("No voices available in this browser");
        return;
      }
      const threshold = silentEndThresholdMs(text.length);

      for (const voice of candidates) {
        if (stopEpochRef.current !== epoch) return; // user pressed stop
        const result = await attempt(synth, voice);
        if (stopEpochRef.current !== epoch) return;
        if (result.error === "canceled" || result.error === "interrupted") return;
        if (!result.error && result.durationMs >= threshold) {
          setSpeaking(false);
          return; // spoke successfully
        }
        console.warn(
          `[tts] voice "${voice.name}" produced no audio${result.error ? ` (${result.error})` : ""} — trying next voice`,
        );
      }

      setSpeaking(false);
      setError(`No working ${language} voice on this device — pick another in Settings`);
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
