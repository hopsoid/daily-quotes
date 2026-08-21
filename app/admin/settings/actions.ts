"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { geocodeLocation } from "@/lib/weather";
import { isValidRefreshTime, isValidTimezone } from "@/lib/validation";

export type SettingsFormState = { ok: true } | { error: string } | null;

const BCP47_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

export async function updateSettings(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  await requireAdmin();

  const adminTimezone = String(formData.get("adminTimezone") ?? "");
  if (!isValidTimezone(adminTimezone)) return { error: "Invalid timezone." };

  // Some browsers submit time inputs as HH:MM:SS — keep the HH:MM prefix.
  const refreshTime = String(formData.get("refreshTime") ?? "").trim().slice(0, 5);
  if (!isValidRefreshTime(refreshTime)) return { error: "Refresh time must be HH:mm." };

  const ttsLanguage = String(formData.get("ttsLanguage") ?? "");
  if (!BCP47_RE.test(ttsLanguage)) return { error: "Invalid BCP-47 language tag." };

  // Voice names are per-browser; the server stores the chosen string as-is.
  const ttsVoice = String(formData.get("ttsVoice") ?? "").trim() || null;
  const picsumEnabled = formData.get("picsumEnabled") === "on";
  const pillsAutoHideEnabled = formData.get("pillsAutoHideEnabled") === "on";

  // Weather: resolve the location text to coordinates at save time. An
  // unchanged location keeps its stored coordinates (no geocode round-trip
  // and immune to geocoder outages); empty clears/hides the weather pill.
  const weatherUnits = formData.get("weatherUnits") === "fahrenheit" ? "fahrenheit" : "celsius";
  const weatherInput = String(formData.get("weatherLocation") ?? "").trim();
  const current = await db.systemSettings.findUnique({ where: { id: 1 } });

  let weatherLocation: string | null = null;
  let weatherLatitude: number | null = null;
  let weatherLongitude: number | null = null;

  if (weatherInput) {
    const unchanged =
      current?.weatherLocation === weatherInput && current?.weatherLatitude !== null;
    if (unchanged && current) {
      weatherLocation = current.weatherLocation;
      weatherLatitude = current.weatherLatitude;
      weatherLongitude = current.weatherLongitude;
    } else {
      const geo = await geocodeLocation(weatherInput);
      if (!geo) {
        return { error: `Couldn't find a place called "${weatherInput}" — try "City, Country".` };
      }
      weatherLocation = geo.name;
      weatherLatitude = geo.latitude;
      weatherLongitude = geo.longitude;
    }
  }

  const data = {
    adminTimezone,
    refreshTime,
    ttsLanguage,
    ttsVoice,
    picsumEnabled,
    pillsAutoHideEnabled,
    weatherLocation,
    weatherLatitude,
    weatherLongitude,
    weatherUnits,
  };
  await db.systemSettings.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true };
}
