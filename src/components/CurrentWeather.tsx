import { useEffect, useRef } from "react";
import { View, Text, Animated, Easing, Platform, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { WeatherData } from "../services/weatherApi";
import { describeWeather } from "../utils/weatherCodes";
import { formatTemp, type WeatherTheme } from "../utils/weatherTheme";

type Props = {
  city: string;
  isCurrentLocation?: boolean;
  updatedAt?: number | null;
  current: WeatherData["current"];
  daily?: WeatherData["daily"];
  unit: "C" | "F";
  theme: WeatherTheme;
};

function formatUpdated(ts?: number | null): string | null {
  if (!ts) return null;
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `Updated ${hrs}h ago`;
}

export default function CurrentWeather({
  city,
  isCurrentLocation = false,
  updatedAt,
  current,
  daily,
  unit,
  theme,
}: Props) {
  const isDay = current.is_day === 1;
  const { label, ionicon, iconColor } = describeWeather(current.weather_code, isDay);
  const temp = formatTemp(current.temperature_2m, unit);
  const feels = formatTemp(current.apparent_temperature, unit);
  const high =
    daily?.temperature_2m_max?.[0] !== undefined
      ? formatTemp(daily.temperature_2m_max[0], unit)
      : null;
  const low =
    daily?.temperature_2m_min?.[0] !== undefined
      ? formatTemp(daily.temperature_2m_min[0], unit)
      : null;

  const [cityName, countryName] = city.includes(",")
    ? [city.split(",")[0].trim(), city.split(",").slice(1).join(",").trim()]
    : [city, ""];

  const updatedLabel = formatUpdated(updatedAt);
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    floatAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [floatAnim]);

  const iconTranslateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -4],
  });
  const iconScale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.98, 1.04],
  });

  return (
    <View style={s.box}>
      {(isCurrentLocation || city === "My location") && (
        <View style={[s.gpsBadge, { backgroundColor: theme.pillBg, borderColor: theme.cardBorder }]}>
          <Ionicons name="navigate" size={11} color={theme.accent} />
          <Text style={[s.gpsText, { color: theme.textSecondary }]}>Current Location</Text>
        </View>
      )}

      <Text style={[s.city, { color: theme.textPrimary }]} numberOfLines={1}>
        {cityName}
      </Text>
      {!!countryName && (
        <Text style={[s.country, { color: theme.textSecondary }]}>{countryName}</Text>
      )}

      <View style={s.heroRow}>
        <Animated.View
          style={[
            s.iconHalo,
            {
              backgroundColor: theme.pillBg,
              borderColor: theme.cardBorder,
              transform: [{ translateY: iconTranslateY }, { scale: iconScale }],
            },
          ]}
        >
          <Ionicons name={ionicon} size={52} color={iconColor} />
        </Animated.View>
        <View style={s.tempWrap}>
          <Text style={[s.temp, { color: theme.textPrimary }]}>{temp}</Text>
          <Text style={[s.degree, { color: theme.textSecondary }]}>°{unit}</Text>
        </View>
      </View>

      <Text style={[s.label, { color: theme.textPrimary }]}>{label}</Text>

      <View style={[s.metaPill, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        {high !== null && low !== null && (
          <>
            <Text style={[s.metaText, { color: theme.textPrimary }]}>H: {high}°</Text>
            <View style={[s.dot, { backgroundColor: theme.textMuted }]} />
            <Text style={[s.metaText, { color: theme.textSecondary }]}>L: {low}°</Text>
            <View style={[s.dot, { backgroundColor: theme.textMuted }]} />
          </>
        )}
        <Text style={[s.metaText, { color: theme.textSecondary }]}>Feels like {feels}°</Text>
      </View>

      {updatedLabel && (
        <Text style={[s.updated, { color: theme.textMuted }]}>{updatedLabel}</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 22,
  },
  gpsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  gpsText: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  city: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.5,
    textAlign: "center",
    maxWidth: "92%",
  },
  country: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 6,
    gap: 16,
  },
  iconHalo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tempWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  temp: {
    fontSize: 78,
    fontWeight: "200",
    letterSpacing: -3,
    lineHeight: 84,
    fontVariant: ["tabular-nums"],
  },
  degree: {
    fontSize: 24,
    fontWeight: "400",
    marginTop: 10,
    marginLeft: 2,
  },
  label: {
    fontSize: 19,
    fontWeight: "600",
    letterSpacing: 0.2,
    marginBottom: 14,
  },
  metaPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    gap: 10,
  },
  metaText: {
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  updated: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 10,
  },
});
