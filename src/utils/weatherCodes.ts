import type { Ionicons } from "@expo/vector-icons";

export type WeatherDescription = {
  label: string;
  icon: string;
  ionicon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
};

export function describeWeather(code: number, isDay = true): WeatherDescription {
  if (code === 0) {
    return isDay
      ? { label: "Clear sky", icon: "☀️", ionicon: "sunny", iconColor: "#FFD76A" }
      : { label: "Clear night", icon: "🌙", ionicon: "moon", iconColor: "#E2E8FF" };
  }
  if (code <= 2) {
    return isDay
      ? { label: "Partly cloudy", icon: "⛅", ionicon: "partly-sunny", iconColor: "#FFE082" }
      : { label: "Partly cloudy", icon: "☁️", ionicon: "cloudy-night", iconColor: "#CBD8F6" };
  }
  if (code === 3) {
    return { label: "Overcast", icon: "☁️", ionicon: "cloudy", iconColor: "#E2E8F0" };
  }
  if (code <= 48) {
    return { label: "Foggy", icon: "🌫️", ionicon: "cloud-outline", iconColor: "#CBD5E1" };
  }
  if (code <= 57) {
    return { label: "Drizzle", icon: "🌦️", ionicon: "rainy-outline", iconColor: "#93C5FD" };
  }
  if (code <= 67) {
    return { label: "Rain", icon: "🌧️", ionicon: "rainy", iconColor: "#7DD3FC" };
  }
  if (code <= 77) {
    return { label: "Snow", icon: "❄️", ionicon: "snow", iconColor: "#E0F2FE" };
  }
  if (code <= 82) {
    return { label: "Rain showers", icon: "🌧️", ionicon: "rainy", iconColor: "#60A5FA" };
  }
  if (code <= 86) {
    return { label: "Snow showers", icon: "🌨️", ionicon: "snow", iconColor: "#BAE6FD" };
  }
  return { label: "Thunderstorm", icon: "⛈️", ionicon: "thunderstorm", iconColor: "#FDE047" };
}
