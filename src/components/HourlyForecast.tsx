import { View, Text, FlatList, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import GlassCard from "./GlassCard";
import type { WeatherData } from "../services/weatherApi";
import { describeWeather } from "../utils/weatherCodes";
import { formatTemp, type WeatherTheme } from "../utils/weatherTheme";

type Props = {
  weather: WeatherData;
  unit: "C" | "F";
  theme: WeatherTheme;
};

export default function HourlyForecast({ weather, unit, theme }: Props) {
  const { hourly, current } = weather;
  let start = hourly.time.findIndex(
    (t) => t.slice(0, 13) >= current.time.slice(0, 13)
  );
  if (start < 0) start = 0;

  const items = hourly.time.slice(start, start + 24).map((t, i) => ({
    time: t,
    temp: hourly.temperature_2m[start + i],
    rain: hourly.precipitation_probability[start + i] ?? 0,
    code: hourly.weather_code[start + i],
    isDay:
      hourly.is_day?.[start + i] !== undefined
        ? hourly.is_day[start + i] === 1
        : Number(t.slice(11, 13)) >= 6 && Number(t.slice(11, 13)) < 19,
  }));

  return (
    <GlassCard title="Hourly Forecast" icon="time-outline" theme={theme}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(i) => i.time}
        contentContainerStyle={s.list}
        renderItem={({ item, index }) => {
          const { ionicon, iconColor } = describeWeather(item.code, item.isDay);
          const isNow = index === 0;

          return (
            <View
              style={[
                s.item,
                isNow && {
                  backgroundColor: theme.pillActiveBg,
                  borderColor: theme.cardBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[s.time, { color: isNow ? theme.textPrimary : theme.textSecondary }]}>
                {isNow ? "Now" : item.time.slice(11, 16)}
              </Text>
              <Ionicons name={ionicon} size={24} color={iconColor} style={s.icon} />
              <Text style={[s.temp, { color: theme.textPrimary }]}>
                {formatTemp(item.temp, unit)}°
              </Text>
              <View style={s.rainRow}>
                {item.rain > 0 ? (
                  <>
                    <Ionicons name="water" size={10} color="#7DD3FC" />
                    <Text style={s.rainText}>{item.rain}%</Text>
                  </>
                ) : (
                  <Text style={[s.rainEmpty, { color: theme.textMuted }]}>—</Text>
                )}
              </View>
            </View>
          );
        }}
      />
    </GlassCard>
  );
}

const s = StyleSheet.create({
  list: {
    gap: 8,
  },
  item: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    minWidth: 64,
  },
  time: {
    fontSize: 12,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  icon: {
    marginVertical: 10,
  },
  temp: {
    fontSize: 16,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  rainRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 6,
    height: 14,
  },
  rainText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#7DD3FC",
    fontVariant: ["tabular-nums"],
  },
  rainEmpty: {
    fontSize: 11,
  },
});
