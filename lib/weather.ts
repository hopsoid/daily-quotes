/**
 * Weather via Open-Meteo (keyless): geocoding resolves the admin's location
 * string once at save time; the display fetches the daily forecast with a
 * 30-minute cache and shows it beside the clock (DESIGN_SPEC §3).
 */

export type WeatherIconName =
  | "sun"
  | "cloud-sun"
  | "cloud"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunder";

export type TodayWeather = {
  tempMax: number;
  tempMin: number;
  condition: string;
  icon: WeatherIconName;
  location: string;
};

/** WMO weather interpretation codes → condition + icon. */
const WMO_CODES: Record<number, { condition: string; icon: WeatherIconName }> = {
  0: { condition: "Clear", icon: "sun" },
  1: { condition: "Partly clear", icon: "cloud-sun" },
  2: { condition: "Partly cloudy", icon: "cloud-sun" },
  3: { condition: "Overcast", icon: "cloud" },
  45: { condition: "Fog", icon: "fog" },
  48: { condition: "Fog", icon: "fog" },
  51: { condition: "Drizzle", icon: "drizzle" },
  53: { condition: "Drizzle", icon: "drizzle" },
  55: { condition: "Drizzle", icon: "drizzle" },
  56: { condition: "Drizzle", icon: "drizzle" },
  57: { condition: "Drizzle", icon: "drizzle" },
  61: { condition: "Rain", icon: "rain" },
  63: { condition: "Rain", icon: "rain" },
  65: { condition: "Rain", icon: "rain" },
  66: { condition: "Rain", icon: "rain" },
  67: { condition: "Rain", icon: "rain" },
  71: { condition: "Snow", icon: "snow" },
  73: { condition: "Snow", icon: "snow" },
  75: { condition: "Snow", icon: "snow" },
  77: { condition: "Snow", icon: "snow" },
  80: { condition: "Rain", icon: "rain" },
  81: { condition: "Rain", icon: "rain" },
  82: { condition: "Rain", icon: "rain" },
  85: { condition: "Snow", icon: "snow" },
  86: { condition: "Snow", icon: "snow" },
  95: { condition: "Thunderstorm", icon: "thunder" },
  96: { condition: "Thunderstorm", icon: "thunder" },
  99: { condition: "Thunderstorm", icon: "thunder" },
};

function describeCode(code: number): { condition: string; icon: WeatherIconName } {
  return WMO_CODES[code] ?? { condition: "—", icon: "cloud" };
}

export type GeocodedLocation = {
  name: string;
  latitude: number;
  longitude: number;
};

/** Resolve a free-text place name to coordinates; null when nothing matches. */
export async function geocodeLocation(query: string): Promise<GeocodedLocation | null> {
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "1");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      results?: { name: string; country?: string; latitude: number; longitude: number }[];
    };
    const hit = data.results?.[0];
    if (!hit) return null;

    return {
      name: hit.country ? `${hit.name}, ${hit.country}` : hit.name,
      latitude: hit.latitude,
      longitude: hit.longitude,
    };
  } catch {
    return null;
  }
}

type WeatherSettings = {
  adminTimezone: string;
  weatherLocation: string | null;
  weatherLatitude: number | null;
  weatherLongitude: number | null;
  weatherUnits: string;
};

/**
 * Today's high/low + condition for the configured location. Returns null
 * (weather pill hidden) when no location is set or the fetch fails. Served
 * from the Next fetch cache for 30 minutes.
 */
export async function getWeather(settings: WeatherSettings): Promise<TodayWeather | null> {
  const { weatherLocation, weatherLatitude, weatherLongitude } = settings;
  if (!weatherLocation || weatherLatitude === null || weatherLongitude === null) return null;

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(weatherLatitude));
    url.searchParams.set("longitude", String(weatherLongitude));
    url.searchParams.set("daily", "temperature_2m_max,temperature_2m_min,weather_code");
    url.searchParams.set("temperature_unit", settings.weatherUnits === "fahrenheit" ? "fahrenheit" : "celsius");
    url.searchParams.set("timezone", settings.adminTimezone || "UTC");
    url.searchParams.set("forecast_days", "1");

    const res = await fetch(url, { next: { revalidate: 1_800 } });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      daily?: {
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        weather_code?: number[];
      };
    };
    const max = data.daily?.temperature_2m_max?.[0];
    const min = data.daily?.temperature_2m_min?.[0];
    const code = data.daily?.weather_code?.[0];
    if (typeof max !== "number" || typeof min !== "number" || typeof code !== "number") {
      return null;
    }

    return {
      tempMax: Math.round(max),
      tempMin: Math.round(min),
      ...describeCode(code),
      location: weatherLocation,
    };
  } catch {
    return null;
  }
}
