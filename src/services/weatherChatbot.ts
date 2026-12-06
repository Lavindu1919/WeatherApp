import {
  getAirQuality,
  getWeather,
  searchCity,
  type AirQualityData,
  type WeatherData,
} from "./weatherApi";
import type { SavedPlace } from "../utils/storage";
import { describeWeather } from "../utils/weatherCodes";
import { formatTemp } from "../utils/weatherTheme";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: number;
  suggestedPlace?: SavedPlace;
};

export type ChatContext = {
  city: string;
  weather: WeatherData | null;
  aqi: AirQualityData | null;
  unit: "C" | "F";
};

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

function compass(deg?: number): string {
  if (deg === undefined) return "";
  return COMPASS[Math.round(deg / 45) % 8];
}

const TIME_STOPWORDS = new Set([
  "the",
  "morning",
  "afternoon",
  "evening",
  "night",
  "today",
  "tomorrow",
  "tonight",
  "now",
  "week",
  "weekend",
  "my",
  "this",
  "next",
  "celsius",
  "fahrenheit",
]);

function extractCityQuery(input: string): string | null {
  const match = input.match(
    /(?:weather|forecast|rain|temp(?:erature)?|how(?:'s| is)(?: it)?|what(?:'s| is)(?: the)?(?: weather)?|check|compare(?:\s+with)?)\s+(?:in|for|at|like in)\s+([a-zA-Z\s-]{2,32})/i
  );
  const candidate = match?.[1]?.trim().replace(/[?.!,]+$/, "");
  if (!candidate) return null;

  const firstWord = candidate.toLowerCase().split(/\s+/)[0];
  if (TIME_STOPWORDS.has(firstWord)) return null;
  return candidate;
}

function formatDayName(isoDate: string): string {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short",
  });
}

function analyzeNext24Hours(weather: WeatherData) {
  const { hourly, current } = weather;
  let start = hourly.time.findIndex((t) => t.slice(0, 13) >= current.time.slice(0, 13));
  if (start < 0) start = 0;
  return hourly.time.slice(start, start + 24).map((t, i) => ({
    time: t,
    hour: Number(t.slice(11, 13)),
    temp: hourly.temperature_2m[start + i],
    rain: hourly.precipitation_probability[start + i] ?? 0,
    code: hourly.weather_code[start + i],
    isDay:
      hourly.is_day?.[start + i] !== undefined
        ? hourly.is_day[start + i] === 1
        : Number(t.slice(11, 13)) >= 6 && Number(t.slice(11, 13)) < 19,
  }));
}

export async function generateWeatherReply(
  rawInput: string,
  ctx: ChatContext
): Promise<{ text: string; suggestedPlace?: SavedPlace }> {
  const q = rawInput.trim();
  const lower = q.toLowerCase();
  const { unit } = ctx;

  // 1. Check if the user is asking about a specific other city
  const cityQuery = extractCityQuery(q);
  if (cityQuery) {
    try {
      const place = await searchCity(cityQuery);
      if (!place) {
        return {
          text: `I couldn't find "${cityQuery}". Try checking the city spelling or ask about another place.`,
        };
      }
      const [w, a] = await Promise.all([
        getWeather(place.latitude, place.longitude),
        getAirQuality(place.latitude, place.longitude).catch(() => null),
      ]);
      const isDay = w.current.is_day === 1;
      const desc = describeWeather(w.current.weather_code, isDay);
      const temp = formatTemp(w.current.temperature_2m, unit);
      const feels = formatTemp(w.current.apparent_temperature, unit);
      const high = formatTemp(w.daily.temperature_2m_max[0], unit);
      const low = formatTemp(w.daily.temperature_2m_min[0], unit);
      const rain = w.daily.precipitation_probability_max[0] ?? 0;
      const aqiPart = a?.current ? ` · AQI ${Math.round(a.current.us_aqi)}` : "";
      const fullName = `${place.name}, ${place.country}`;

      return {
        text: `${desc.icon} ${fullName} is currently ${temp}°${unit} (${desc.label}, feels like ${feels}°${unit}). Today's high/low is ${high}°/${low}° with a ${rain}% rain chance${aqiPart}.`,
        suggestedPlace: {
          lat: place.latitude,
          lon: place.longitude,
          name: fullName,
        },
      };
    } catch {
      return {
        text: `I had trouble reaching the weather service for "${cityQuery}". Please check your connection and try again.`,
      };
    }
  }

  // Require loaded weather for local/context questions
  if (!ctx.weather) {
    return {
      text: `I don't have a city loaded yet! Search a city, tap "Use Current Location", or ask me something like "What's the weather in Tokyo?".`,
    };
  }

  const w = ctx.weather;
  const cityShort = ctx.city.split(",")[0].trim() || "your area";
  const isDay = w.current.is_day === 1;
  const desc = describeWeather(w.current.weather_code, isDay);
  const temp = formatTemp(w.current.temperature_2m, unit);
  const feels = formatTemp(w.current.apparent_temperature, unit);
  const high = formatTemp(w.daily.temperature_2m_max[0], unit);
  const low = formatTemp(w.daily.temperature_2m_min[0], unit);
  const rainToday = w.daily.precipitation_probability_max[0] ?? 0;
  const uv = Math.round(w.daily.uv_index_max[0] ?? 0);
  const wind = Math.round(w.current.wind_speed_10m);
  const next24 = analyzeNext24Hours(w);

  // 2. Rain / Umbrella intent
  if (/rain|umbrella|wet|drizzle|storm|precip|shower/.test(lower)) {
    const rainyHours = next24.filter((h) => h.rain >= 40);
    const peak = next24.reduce((best, cur) => (cur.rain > best.rain ? cur : best), next24[0]);

    if (lower.includes("tomorrow") && w.daily.time.length > 1) {
      const tomRain = w.daily.precipitation_probability_max[1] ?? 0;
      const tomDesc = describeWeather(w.daily.weather_code[1], true);
      return {
        text: `Tomorrow in ${cityShort} looks ${tomDesc.label.toLowerCase()} with a ${tomRain}% chance of rain. ${
          tomRain >= 50 ? "Keep an umbrella handy!" : "Unlikely to need an umbrella."
        }`,
      };
    }

    if (rainToday >= 50 || rainyHours.length > 0) {
      return {
        text: `☔ Yes, pack an umbrella for ${cityShort}. Today's max rain chance is ${rainToday}%, peaking around ${peak.time.slice(
          11,
          16
        )} (${peak.rain}%).`,
      };
    }
    return {
      text: `You likely won't need an umbrella in ${cityShort} today — rain chance stays low (max ${peak.rain}% around ${peak.time.slice(
        11,
        16
      )}).`,
    };
  }

  // 3. Outfit / What to wear intent
  if (/wear|outfit|cloth|jacket|coat|dress|cold|hot|chilly/.test(lower)) {
    const feelsC = w.current.apparent_temperature;
    const layers: string[] = [];
    if (feelsC <= 5) layers.push("a warm winter coat and thermal layers");
    else if (feelsC <= 13) layers.push("a medium jacket or sweater");
    else if (feelsC <= 20) layers.push("a light layer or long-sleeve shirt");
    else if (feelsC <= 27) layers.push("light, breathable clothing");
    else layers.push("very light, airy fabrics and stay hydrated");

    if (rainToday >= 45) layers.push("a waterproof shell or compact umbrella");
    if (wind >= 28) layers.push("a wind-resistant outer layer");
    if (uv >= 5 && isDay) layers.push("sunglasses and SPF 30+");

    return {
      text: `In ${cityShort}, it's ${temp}°${unit} (feels like ${feels}°${unit}) with ${wind} km/h wind and ${rainToday}% rain chance. I'd recommend ${layers.join(
        ", "
      )}.`,
    };
  }

  // 4. Best time to go outside / Run / Walk / Exercise
  if (/best time|outside|walk|run|jog|exercise|workout|picnic|outdoor/.test(lower)) {
    const dryDaySlots = next24.filter((h) => h.isDay && h.rain < 35);
    const aqiVal = ctx.aqi?.current?.us_aqi;
    const aqiNote =
      aqiVal !== undefined
        ? aqiVal <= 50
          ? `Air quality is Good (${Math.round(aqiVal)} AQI).`
          : aqiVal <= 100
          ? `Air quality is Moderate (${Math.round(aqiVal)} AQI).`
          : `Heads up: air quality is elevated (${Math.round(aqiVal)} AQI), so consider lighter intensity.`
        : "";

    if (dryDaySlots.length > 0) {
      const best = dryDaySlots.reduce((acc, cur) =>
        Math.abs(cur.temp - 21) + cur.rain * 0.2 < Math.abs(acc.temp - 21) + acc.rain * 0.2
          ? cur
          : acc
      );
      return {
        text: `The nicest window in ${cityShort} looks to be around ${best.time.slice(
          11,
          16
        )} (${formatTemp(best.temp, unit)}°${unit}, ${best.rain}% rain chance). ${aqiNote}`.trim(),
      };
    }

    return {
      text: `Conditions look unsettled over the next 24h in ${cityShort} (up to ${rainToday}% rain chance). ${aqiNote}`.trim(),
    };
  }

  // 5. Air quality intent
  if (/aqi|air|pollut|pm2|pm10|ozone|smog|breath|mask/.test(lower)) {
    if (!ctx.aqi?.current) {
      return {
        text: `Air quality data isn't available for ${cityShort} right now. Try pulling down to refresh.`,
      };
    }
    const { us_aqi, pm2_5, pm10, ozone } = ctx.aqi.current;
    const score = Math.round(us_aqi);
    const status =
      score <= 50
        ? "Good"
        : score <= 100
        ? "Moderate"
        : score <= 150
        ? "Unhealthy for Sensitive Groups"
        : "Unhealthy";
    const extras = [
      `PM2.5: ${pm2_5.toFixed(1)} µg/m³`,
      pm10 !== undefined ? `PM10: ${pm10.toFixed(1)} µg/m³` : null,
      ozone !== undefined ? `O₃: ${Math.round(ozone)} µg/m³` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      text: `Air quality in ${cityShort} is ${status} (${score} US AQI). ${extras}. ${
        score <= 100
          ? "Fine for regular outdoor plans."
          : "Consider reducing intense outdoor workouts."
      }`,
    };
  }

  // 6. Sun / UV / Sunrise / Sunset
  if (/sunrise|sunset|sun|uv|spf|sunscreen|daylight|dark/.test(lower)) {
    const rise = w.daily.sunrise[0].slice(11, 16);
    const set = w.daily.sunset[0].slice(11, 16);
    const uvAdvice =
      uv <= 2
        ? "Low UV — minimal protection needed."
        : uv <= 5
        ? "Moderate UV — wear sunglasses."
        : "High UV — apply SPF 30+ and seek shade around midday.";
    return {
      text: `☀️ In ${cityShort} today, sunrise is at ${rise} and sunset is at ${set}. Peak UV index is ${uv}. ${uvAdvice}`,
    };
  }

  // 7. Wind / Humidity / Pressure
  if (/wind|gust|breeze|humid|pressure|hpa/.test(lower)) {
    const dir = compass(w.current.wind_direction_10m);
    const gusts =
      w.current.wind_gusts_10m !== undefined
        ? ` (gusts up to ${Math.round(w.current.wind_gusts_10m)} km/h)`
        : "";
    return {
      text: `💨 ${cityShort} currently has ${wind} km/h${
        dir ? ` ${dir}` : ""
      } wind${gusts}, ${Math.round(w.current.relative_humidity_2m)}% humidity, and ${Math.round(
        w.current.pressure_msl
      )} hPa pressure.`,
    };
  }

  // 8. Tomorrow / Weekend / Weekly Forecast
  if (/tomorrow|weekend|week|7[\s-]?day|forecast|outlook/.test(lower)) {
    if (lower.includes("tomorrow") && w.daily.time.length > 1) {
      const tomDesc = describeWeather(w.daily.weather_code[1], true);
      const tomMax = formatTemp(w.daily.temperature_2m_max[1], unit);
      const tomMin = formatTemp(w.daily.temperature_2m_min[1], unit);
      const tomRain = w.daily.precipitation_probability_max[1] ?? 0;
      return {
        text: `${tomDesc.icon} Tomorrow in ${cityShort}: ${tomDesc.label}, high ${tomMax}°${unit} / low ${tomMin}°${unit}, with a ${tomRain}% chance of rain.`,
      };
    }

    const weekendDays = w.daily.time
      .map((t, i) => ({
        date: t,
        day: formatDayName(t),
        max: formatTemp(w.daily.temperature_2m_max[i], unit),
        min: formatTemp(w.daily.temperature_2m_min[i], unit),
        rain: w.daily.precipitation_probability_max[i] ?? 0,
        label: describeWeather(w.daily.weather_code[i], true).label,
      }))
      .filter((d) => (lower.includes("weekend") ? d.day === "Sat" || d.day === "Sun" : true));

    const slice = weekendDays.slice(0, lower.includes("weekend") ? 2 : 5);
    const summary = slice
      .map((d) => `• ${d.day}: ${d.label}, ${d.max}°/${d.min}° (${d.rain}% rain)`)
      .join("\n");

    return {
      text: `${lower.includes("weekend") ? "Weekend" : "Upcoming"} outlook for ${cityShort}:\n${summary}`,
    };
  }

  // 9. Greeting / General summary / Fallback
  return {
    text: `${desc.icon} Right now in ${cityShort}, it's ${temp}°${unit} and ${desc.label.toLowerCase()} (feels like ${feels}°${unit}, H: ${high}° / L: ${low}°).\n\nYou can ask me:\n• "Should I take an umbrella?"\n• "What should I wear today?"\n• "Best time to go for a walk?"\n• "What's the weather in Tokyo?"`,
  };
}
