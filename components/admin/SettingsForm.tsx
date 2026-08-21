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
  values: {
    adminTimezone: string;
    refreshTime: string;
    ttsLanguage: string;
    ttsVoice: string | null;
    picsumEnabled: boolean;
    pillsAutoHideEnabled: boolean;
    weatherLocation: string | null;
    weatherUnits: string;
  };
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

  // Inputs are uncontrolled (defaultValue), which React only applies at
  // mount — re-key the form on the saved values so the post-save re-render
  // remounts it showing exactly what the server now holds.
  const formKey = [
    values.adminTimezone,
    values.refreshTime,
    values.ttsLanguage,
    values.ttsVoice ?? "",
    values.picsumEnabled,
    values.pillsAutoHideEnabled,
    values.weatherLocation ?? "",
    values.weatherUnits,
  ].join("|");

  return (
    <form key={formKey} action={formAction} className="space-y-6">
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

      <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <input
          type="checkbox"
          name="picsumEnabled"
          defaultChecked={values.picsumEnabled}
          className="mt-0.5 h-4 w-4 accent-white"
        />
        <span className="font-sans text-sm text-white/80">
          Auto-fetch backgrounds from Picsum
          <span className="mt-0.5 block text-xs text-white/50">
            When no uploaded background matches a quote by tags, fetch a random
            photo from picsum.photos (no API key). Uncheck to fall back to
            built-in gradients. Uploaded and pinned backgrounds always take
            priority.
          </span>
        </span>
      </label>

      <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <input
          type="checkbox"
          name="pillsAutoHideEnabled"
          defaultChecked={values.pillsAutoHideEnabled}
          className="mt-0.5 h-4 w-4 accent-white"
        />
        <span className="font-sans text-sm text-white/80">
          Auto-hide clock, weather and controls
          <span className="mt-0.5 block text-xs text-white/50">
            Fade the date, weather and corner buttons out after 10 seconds of
            inactivity; any movement brings them back. Uncheck to keep them
            always visible. The mouse cursor still hides on its own after 3
            seconds.
          </span>
        </span>
      </label>

      <div className="space-y-5 rounded-xl border border-white/10 bg-white/5 p-5">
        <p className="font-sans text-xs uppercase tracking-widest text-white/50">Weather</p>
        <label className="block">
          <span className={LABEL}>Location</span>
          <input
            name="weatherLocation"
            defaultValue={values.weatherLocation ?? ""}
            placeholder="City name, e.g. Paris — leave empty to disable"
            className={FIELD}
          />
          <span className="mt-1.5 block font-sans text-xs text-white/40">
            Resolved against Open-Meteo geocoding when saved; the daily high
            and low show beside the clock on the display.
          </span>
        </label>
        <label className="block max-w-48">
          <span className={LABEL}>Units</span>
          <select name="weatherUnits" defaultValue={values.weatherUnits} className={FIELD}>
            <option value="celsius">Celsius (°C)</option>
            <option value="fahrenheit">Fahrenheit (°F)</option>
          </select>
        </label>
      </div>

      {state && "ok" in state && (
        <p className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 font-sans text-sm text-emerald-300">
          Settings saved — the display picks them up within a minute.
        </p>
      )}

      {state && "error" in state && (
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
