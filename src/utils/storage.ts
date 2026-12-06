import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AirQualityData, WeatherData } from "../services/weatherApi";

export type SavedPlace = {
  lat: number;
  lon: number;
  name: string;
  isCurrentLocation?: boolean;
};

export type CachedForecast = {
  place: SavedPlace;
  weather: WeatherData;
  aqi: AirQualityData | null;
  updatedAt: number;
};

const RECENT_PLACES_KEY = "recent_places_v2";
const LEGACY_RECENT_KEY = "recent_cities";
const WEATHER_CACHE_KEY = "weather_cache_v1";
const RAIN_ALERT_DATE_KEY = "rain_alert_last_date";

export async function getRecentPlaces(): Promise<SavedPlace[]> {
  const raw = await AsyncStorage.getItem(RECENT_PLACES_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as SavedPlace[];
    } catch {
      return [];
    }
  }
  // Clean fallback if legacy string-only entries exist
  const legacy = await AsyncStorage.getItem(LEGACY_RECENT_KEY);
  if (legacy) {
    await AsyncStorage.removeItem(LEGACY_RECENT_KEY);
  }
  return [];
}

export async function addRecentPlace(place: SavedPlace): Promise<SavedPlace[]> {
  if (place.isCurrentLocation) {
    return getRecentPlaces();
  }
  const short = place.name.split(",")[0].trim().toLowerCase();
  const list = await getRecentPlaces();
  const updated = [
    place,
    ...list.filter((p) => p.name.split(",")[0].trim().toLowerCase() !== short),
  ].slice(0, 6);
  await AsyncStorage.setItem(RECENT_PLACES_KEY, JSON.stringify(updated));
  return updated;
}

export async function removeRecentPlace(name: string): Promise<SavedPlace[]> {
  const list = await getRecentPlaces();
  const updated = list.filter((p) => p.name !== name);
  await AsyncStorage.setItem(RECENT_PLACES_KEY, JSON.stringify(updated));
  return updated;
}

export async function saveUnit(u: "C" | "F") {
  await AsyncStorage.setItem("unit", u);
}

export async function loadUnit(): Promise<"C" | "F"> {
  return ((await AsyncStorage.getItem("unit")) as "C" | "F") ?? "C";
}

export async function saveLast(c: SavedPlace) {
  await AsyncStorage.setItem("last_city", JSON.stringify(c));
}

export async function loadLast(): Promise<SavedPlace | null> {
  const raw = await AsyncStorage.getItem("last_city");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SavedPlace;
  } catch {
    return null;
  }
}

export async function saveWeatherCache(cache: CachedForecast) {
  await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));
}

export async function loadWeatherCache(): Promise<CachedForecast | null> {
  const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CachedForecast;
  } catch {
    return null;
  }
}

export async function getLastRainAlertDate(): Promise<string | null> {
  return AsyncStorage.getItem(RAIN_ALERT_DATE_KEY);
}

export async function setLastRainAlertDate(date: string) {
  await AsyncStorage.setItem(RAIN_ALERT_DATE_KEY, date);
}
