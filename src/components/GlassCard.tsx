import type { ReactNode } from "react";
import { View, Text, StyleSheet, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { WeatherTheme } from "../utils/weatherTheme";

type Props = {
  title?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  theme: WeatherTheme;
  style?: ViewStyle;
  children: ReactNode;
};

export default function GlassCard({ title, icon, theme, style, children }: Props) {
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        },
        style,
      ]}
    >
      {title && (
        <View style={s.header}>
          {icon && <Ionicons name={icon} size={14} color={theme.textSecondary} />}
          <Text style={[s.title, { color: theme.textSecondary }]}>{title}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
});
