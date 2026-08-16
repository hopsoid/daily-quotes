"use client";

import { useActionState, useEffect, useState } from "react";
import { updateSettings, type SettingsFormState } from "@/app/admin/settings/actions";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 font-sans text-white focus:border-white/40 focus:outline-none";
const LABEL = "mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60";

export function SettingsForm({
  timezones,
  languages,
  values,
}: {
  timezones: string[];
  languages: string[];
  values: { adminTimezone: string; refreshTime: string; ttsLanguage: string; ttsVoice: string | null };
}) {
  const [state, formAction, pending] = useActionState<SettingsFormState, FormData>(
    updateSettings,
    null,
  );
  const [language, setLanguage] = useState(values.ttsLanguage);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Voice lists are per-browser and load asynchronously (PRD §3C).
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const sync = () => setVoices(synth.getVoices());
    sync();
    synth.addEventListener("voiceschanged", sync);
    return () => synth.removeEventListener("voiceschanged", sync);
  }, []);

  const languageVoices = voices.filter((voice) => voice.lang === language);
  const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL}>Timezone</span>
          <select name="adminTimezone" defaultValue={values.adminTimezone} className={FIELD}>
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={LABEL}>Daily refresh time</span>
          <input
            type="time"
            name="refreshTime"
            defaultValue={values.refreshTime}
            required
            className={FIELD}
          />
        </label>

        <label className="block">
          <span className={LABEL}>TTS language</span>
          <select
            name="ttsLanguage"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className={FIELD}
          >
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={LABEL}>TTS voice (this browser)</span>
          <select
            name="ttsVoice"
            defaultValue={values.ttsVoice ?? ""}
            className={FIELD}
            disabled={!ttsSupported || languageVoices.length === 0}
          >
            <option value="">
              {ttsSupported
                ? languageVoices.length === 0
                  ? "No voices for this language"
                  : "Browser default"
                : "Speech unavailable here"}
            </option>
            {languageVoices.map((voice) => (
              <option key={voice.name} value={voice.name}>
                {voice.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state?.error && (
        <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-sm text-rose-300">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-white px-5 py-2.5 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
