export type GeoPlace = {
  id: number;
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
};

export type WeatherData = {
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    wind_speed_10m: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
    weather_code: number;
    pressure_msl: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
    is_day?: number[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    weather_code: number[];
    sunrise: string[];
    sunset: string[];
    uv_index_max: number[];
    precipitation_probability_max: number[];
  };
};

export type AirQualityData = {
  current?: {
    us_aqi: number;
    pm2_5: number;
    pm10?: number;
    ozone?: number;
  };
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function searchCity(name: string): Promise<GeoPlace | undefined> {
  const data = await fetchJson<{ results?: GeoPlace[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`
  );
  return data.results?.[0];
}

export async function searchCities(name: string): Promise<GeoPlace[]> {
  const data = await fetchJson<{ results?: GeoPlace[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5`
  );
  return data.results ?? [];
}

export async function getWeather(lat: number, lon: number): Promise<WeatherData> {
  return fetchJson<WeatherData>(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code,pressure_msl,is_day` +
      `&hourly=temperature_2m,precipitation_probability,weather_code,is_day` +
      `&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset,uv_index_max,precipitation_probability_max` +
      `&timezone=auto`
  );
}

export async function getAirQuality(lat: number, lon: number): Promise<AirQualityData> {
  return fetchJson<AirQualityData>(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,ozone`
  );
}
