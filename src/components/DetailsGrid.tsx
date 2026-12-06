import { useEffect, useRef } from "react";
import { View, Text, Animated, Easing, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import GlassCard from "./GlassCard";
import type { WeatherData } from "../services/weatherApi";
import { formatTemp, type WeatherTheme } from "../utils/weatherTheme";

type Props = {
  weather: WeatherData;
  unit: "C" | "F";
  theme: WeatherTheme;
};

type MetricTile = {
  label: string;
  value: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

function compassDirection(deg?: number): string {
  if (deg === undefined) return "";
  return COMPASS[Math.round(deg / 45) % 8];
}

function uvHint(uv: number): string {
  if (uv <= 2) return "Low — minimal protection";
  if (uv <= 5) return "Moderate — wear sunglasses";
  if (uv <= 7) return "High — use SPF 30+";
  if (uv <= 10) return "Very high — seek shade";
  return "Extreme — avoid midday sun";
}

function humidityHint(h: number): string {
  if (h < 30) return "Dry air";
  if (h <= 60) return "Comfortable";
  if (h <= 75) return "Slightly humid";
  return "Very humid";
}

function windHint(w: number, gusts?: number): string {
  if (gusts !== undefined && gusts - w >= 12) {
    return `Gusts up to ${Math.round(gusts)} km/h`;
  }
  if (w < 12) return "Calm breeze";
  if (w < 28) return "Moderate wind";
  if (w < 45) return "Breezy";
  return "Strong gusts";
}

function parseMinutes(iso: string): number {
  const hh = Number(iso.slice(11, 13));
  const mm = Number(iso.slice(14, 16));
  return hh * 60 + mm;
}

export default function DetailsGrid({ weather, unit, theme }: Props) {
  const { current, daily } = weather;
  const uv = Math.round(daily.uv_index_max[0]);
  const humidity = Math.round(current.relative_humidity_2m);
  const wind = Math.round(current.wind_speed_10m);
  const dir = compassDirection(current.wind_direction_10m);
  const rain = daily.precipitation_probability_max[0] ?? 0;
  const pressure = Math.round(current.pressure_msl);
  const feels = formatTemp(current.apparent_temperature, unit);
  const actual = formatTemp(current.temperature_2m, unit);

  const tiles: MetricTile[] = [
    {
      label: "Feels Like",
      value: `${feels}°`,
      hint: feels === actual ? "Similar to actual" : feels > actual ? "Feels warmer" : "Feels cooler",
      icon: "thermometer-outline",
    },
    {
      label: "Humidity",
      value: `${humidity}%`,
      hint: humidityHint(humidity),
      icon: "water-outline",
    },
    {
      label: "Wind",
      value: dir ? `${wind} km/h ${dir}` : `${wind} km/h`,
      hint: windHint(wind, current.wind_gusts_10m),
      icon: "compass-outline",
    },
    {
      label: "UV Index",
      value: `${uv}`,
      hint: uvHint(uv),
      icon: "sunny-outline",
    },
    {
      label: "Rain Chance",
      value: `${rain}%`,
      hint: rain >= 60 ? "Take an umbrella" : rain >= 25 ? "Slight chance" : "Mostly dry",
      icon: "rainy-outline",
    },
    {
      label: "Pressure",
      value: `${pressure} hPa`,
      hint: pressure >= 1020 ? "High pressure" : pressure <= 1005 ? "Low pressure" : "Normal range",
      icon: "speedometer-outline",
    },
  ];

  const sunriseStr = daily.sunrise[0].slice(11, 16);
  const sunsetStr = daily.sunset[0].slice(11, 16);
  const nowMins = parseMinutes(current.time);
  const riseMins = parseMinutes(daily.sunrise[0]);
  const setMins = parseMinutes(daily.sunset[0]);
  const span = Math.max(1, setMins - riseMins);
  const sunProgress = Math.max(0, Math.min(1, (nowMins - riseMins) / span));
  const isDaylight = nowMins >= riseMins && nowMins <= setMins;

  const progressAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    progressAnim.setValue(0);
    Animated.timing(progressAnim, {
      toValue: sunProgress,
      duration: 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [sunProgress, progressAnim]);

  const animatedWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View>
      <View style={s.grid}>
        {tiles.map((tile) => (
          <View
            key={tile.label}
            style={[
              s.cell,
              {
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <View style={s.cellHeader}>
              <Ionicons name={tile.icon} size={14} color={theme.textSecondary} />
              <Text style={[s.label, { color: theme.textSecondary }]}>{tile.label}</Text>
            </View>
            <Text style={[s.value, { color: theme.textPrimary }]} numberOfLines={1}>
              {tile.value}
            </Text>
            <Text style={[s.hint, { color: theme.textMuted }]} numberOfLines={1}>
              {tile.hint}
            </Text>
          </View>
        ))}
      </View>

      <GlassCard title="Sun Cycle" icon="sunny-outline" theme={theme}>
        <View style={s.sunTimesRow}>
          <View>
            <Text style={[s.sunLabel, { color: theme.textSecondary }]}>Sunrise</Text>
            <Text style={[s.sunValue, { color: theme.textPrimary }]}>{sunriseStr}</Text>
          </View>
          <View style={s.sunStatusBadge}>
            <Ionicons
              name={isDaylight ? "sunny" : "moon"}
              size={14}
              color={isDaylight ? "#FDE047" : "#CBD5E1"}
            />
            <Text style={[s.sunStatusText, { color: theme.textSecondary }]}>
              {isDaylight ? "Daylight" : "Nighttime"}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={[s.sunLabel, { color: theme.textSecondary }]}>Sunset</Text>
            <Text style={[s.sunValue, { color: theme.textPrimary }]}>{sunsetStr}</Text>
          </View>
        </View>

        <View style={s.trackWrap}>
          <View style={[s.trackBg, { backgroundColor: theme.pillBg }]}>
            <Animated.View style={[s.trackFillWrap, { width: animatedWidth }]}>
              <LinearGradient
                colors={["#FDE68A", "#F59E0B"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.trackFill}
              />
            </Animated.View>
          </View>
          <Animated.View
            style={[
              s.sunDot,
              {
                left: animatedWidth,
                backgroundColor: isDaylight ? "#FDE047" : "#94A3B8",
              },
            ]}
          />
        </View>
      </GlassCard>
    </View>
  );
}

const s = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  cell: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  cellHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  value: {
    fontSize: 22,
    fontWeight: "600",
    marginTop: 10,
    fontVariant: ["tabular-nums"],
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "500",
  },
  sunTimesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sunLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  sunValue: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  sunStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  sunStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  trackWrap: {
    height: 16,
    justifyContent: "center",
    position: "relative",
  },
  trackBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  trackFillWrap: {
    height: "100%",
    overflow: "hidden",
    borderRadius: 3,
  },
  trackFill: {
    flex: 1,
    borderRadius: 3,
  },
  sunDot: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
