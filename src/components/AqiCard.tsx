import { useEffect, useRef } from "react";
import { View, Text, Animated, Easing, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import GlassCard from "./GlassCard";
import type { AirQualityData } from "../services/weatherApi";
import type { WeatherTheme } from "../utils/weatherTheme";

function aqiInfo(aqi: number) {
  if (aqi <= 50) {
    return {
      label: "Good",
      color: "#4ADE80",
      advice: "Clean air — ideal for outdoor activities.",
    };
  }
  if (aqi <= 100) {
    return {
      label: "Moderate",
      color: "#FACC15",
      advice: "Acceptable air quality for most people.",
    };
  }
  if (aqi <= 150) {
    return {
      label: "Sensitive",
      color: "#FB923C",
      advice: "Sensitive groups should limit prolonged exertion.",
    };
  }
  if (aqi <= 200) {
    return {
      label: "Unhealthy",
      color: "#F87171",
      advice: "Reduce outdoor exertion if you feel symptoms.",
    };
  }
  return {
    label: "Very Unhealthy",
    color: "#C084FC",
    advice: "Avoid prolonged outdoor exposure.",
  };
}

export default function AqiCard({
  aqi,
  theme,
}: {
  aqi: AirQualityData | null;
  theme: WeatherTheme;
}) {
  if (!aqi?.current) return null;
  const score = Math.round(aqi.current.us_aqi ?? 0);
  const pm25 = Number(aqi.current.pm2_5 ?? 0).toFixed(1);
  const pm10 = aqi.current.pm10 !== undefined ? Number(aqi.current.pm10).toFixed(1) : null;
  const ozone = aqi.current.ozone !== undefined ? Math.round(aqi.current.ozone) : null;
  const { label, color, advice } = aqiInfo(score);
  const pct = Math.max(2, Math.min(98, (score / 300) * 100));
  const markerAnim = useRef(new Animated.Value(2)).current;

  useEffect(() => {
    markerAnim.setValue(2);
    Animated.timing(markerAnim, {
      toValue: pct,
      duration: 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [pct, markerAnim]);

  const animatedLeft = markerAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <GlassCard title="Air Quality" icon="leaf-outline" theme={theme}>
      <View style={s.topRow}>
        <View style={s.scoreRow}>
          <Text style={[s.score, { color: theme.textPrimary }]}>{score}</Text>
          <View style={[s.badge, { backgroundColor: `${color}28`, borderColor: color }]}>
            <View style={[s.badgeDot, { backgroundColor: color }]} />
            <Text style={[s.badgeText, { color }]}>{label}</Text>
          </View>
        </View>

        <View style={[s.pmChip, { backgroundColor: theme.pillBg }]}>
          <Text style={[s.pmLabel, { color: theme.textSecondary }]}>PM2.5</Text>
          <Text style={[s.pmValue, { color: theme.textPrimary }]}>{pm25} µg/m³</Text>
        </View>
      </View>

      <Text style={[s.advice, { color: theme.textSecondary }]}>{advice}</Text>

      <View style={s.barWrap}>
        <LinearGradient
          colors={["#4ADE80", "#FACC15", "#FB923C", "#F87171", "#A855F7"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={s.bar}
        />
        <Animated.View style={[s.marker, { left: animatedLeft }]} />
      </View>

      {(pm10 !== null || ozone !== null) && (
        <View style={s.pollutantRow}>
          {pm10 !== null && (
            <View style={[s.miniChip, { backgroundColor: theme.pillBg }]}>
              <Text style={[s.miniLabel, { color: theme.textMuted }]}>PM10</Text>
              <Text style={[s.miniVal, { color: theme.textPrimary }]}>{pm10} µg/m³</Text>
            </View>
          )}
          {ozone !== null && (
            <View style={[s.miniChip, { backgroundColor: theme.pillBg }]}>
              <Text style={[s.miniLabel, { color: theme.textMuted }]}>O₃</Text>
              <Text style={[s.miniVal, { color: theme.textPrimary }]}>{ozone} µg/m³</Text>
            </View>
          )}
        </View>
      )}
    </GlassCard>
  );
}

const s = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  score: {
    fontSize: 32,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  pmChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "flex-end",
  },
  pmLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  pmValue: {
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  advice: {
    fontSize: 13,
    marginBottom: 14,
  },
  barWrap: {
    height: 16,
    justifyContent: "center",
    position: "relative",
  },
  bar: {
    height: 6,
    borderRadius: 3,
  },
  marker: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#0F172A",
    marginLeft: -7,
  },
  pollutantRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  miniChip: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: "700",
  },
  miniVal: {
    fontSize: 12,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
});
