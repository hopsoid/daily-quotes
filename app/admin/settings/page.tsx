import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";

const TTS_LANGUAGES = [
  "en-US", "en-GB", "fr-FR", "es-ES", "de-DE", "it-IT", "pt-BR", "nl-NL",
  "sv-SE", "pl-PL", "tr-TR", "ru-RU", "ja-JP", "ko-KR", "zh-CN", "hi-IN", "ar-SA",
];

function timezoneOptions(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["UTC"];
  }
}

export default async function SettingsPage() {
  const settings = await getSettings();
  const timezones = timezoneOptions();
  if (!timezones.includes(settings.adminTimezone)) {
    timezones.push(settings.adminTimezone);
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
      <h2 className="mb-5 font-serif text-2xl">Display settings</h2>
      <SettingsForm
        timezones={timezones}
        languages={TTS_LANGUAGES}
        values={{
          adminTimezone: settings.adminTimezone,
          refreshTime: settings.refreshTime,
          ttsLanguage: settings.ttsLanguage,
          ttsVoice: settings.ttsVoice,
          picsumEnabled: settings.picsumEnabled,
          pillsAutoHideEnabled: settings.pillsAutoHideEnabled,
          weatherLocation: settings.weatherLocation,
          weatherUnits: settings.weatherUnits,
        }}
      />
    </section>
  );
}
