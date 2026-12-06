import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, Animated, Easing, Platform, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { describeWeather } from "../utils/weatherCodes";
import { formatTemp, type WeatherTheme } from "../utils/weatherTheme";

type Props = {
  date: string;
  max: number;
  min: number;
  code: number;
  rainChance?: number;
  uvMax?: number;
  sunrise?: string;
  sunset?: string;
  weekMin: number;
  weekMax: number;
  isToday?: boolean;
  isLast?: boolean;
  unit: "C" | "F";
  theme: WeatherTheme;
};

export default function ForecastItem({
  date,
  max,
  min,
  code,
  rainChance = 0,
  uvMax,
  sunrise,
  sunset,
  weekMin,
  weekMax,
  isToday = false,
  isLast = false,
  unit,
  theme,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const expandAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(expandAnim, {
      toValue: expanded ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [expanded, expandAnim]);

  const chevronRotate = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });
  const detailTranslateY = expandAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-6, 0],
  });

  const day = isToday
    ? "Today"
    : new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" });
  const { label, ionicon, iconColor } = describeWeather(code, true);

  const range = Math.max(1, weekMax - weekMin);
  const leftPct = Math.max(0, Math.min(100, ((min - weekMin) / range) * 100));
  const widthPct = Math.max(10, Math.min(100 - leftPct, ((max - min) / range) * 100));

  return (
    <View
      style={[
        !isLast && { borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.1)" },
      ]}
    >
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}
      >
        <Text style={[s.day, { color: theme.textPrimary }]}>{day}</Text>

        <View style={s.iconCol}>
          <Ionicons name={ionicon} size={22} color={iconColor} />
          {rainChance >= 20 && <Text style={s.rain}>{rainChance}%</Text>}
        </View>

        <Text style={[s.min, { color: theme.textSecondary }]}>{formatTemp(min, unit)}°</Text>

        <View style={[s.barTrack, { backgroundColor: theme.pillBg }]}>
          <LinearGradient
            colors={["#60A5FA", "#FBBF24", "#FB923C"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              s.barFill,
              {
                left: `${leftPct}%`,
                width: `${widthPct}%`,
              },
            ]}
          />
        </View>

        <Text style={[s.max, { color: theme.textPrimary }]}>{formatTemp(max, unit)}°</Text>
        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
        </Animated.View>
      </Pressable>

      {expanded && (
        <Animated.View
          style={[
            s.details,
            {
              backgroundColor: theme.pillBg,
              opacity: expandAnim,
              transform: [{ translateY: detailTranslateY }],
            },
          ]}
        >
          <Text style={[s.condition, { color: theme.textPrimary }]}>{label}</Text>
          <View style={s.detailChips}>
            <Text style={[s.detailItem, { color: theme.textSecondary }]}>
              Rain: {rainChance}%
            </Text>
            {uvMax !== undefined && (
              <Text style={[s.detailItem, { color: theme.textSecondary }]}>
                UV Peak: {Math.round(uvMax)}
              </Text>
            )}
            {sunrise && (
              <Text style={[s.detailItem, { color: theme.textSecondary }]}>
                Sunrise: {sunrise.slice(11, 16)}
              </Text>
            )}
            {sunset && (
              <Text style={[s.detailItem, { color: theme.textSecondary }]}>
                Sunset: {sunset.slice(11, 16)}
              </Text>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 10,
  },
  day: {
    width: 52,
    fontSize: 15,
    fontWeight: "600",
  },
  iconCol: {
    width: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  rain: {
    fontSize: 10,
    fontWeight: "700",
    color: "#7DD3FC",
    marginTop: 1,
    fontVariant: ["tabular-nums"],
  },
  min: {
    width: 34,
    textAlign: "right",
    fontSize: 15,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    position: "relative",
  },
  barFill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderRadius: 3,
  },
  max: {
    width: 34,
    textAlign: "right",
    fontSize: 15,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  details: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  condition: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 4,
  },
  detailChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  detailItem: {
    fontSize: 12,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
});
