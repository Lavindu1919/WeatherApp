import { View, TextInput, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { WeatherTheme } from "../utils/weatherTheme";

type Props = {
  value: string;
  onChange: (t: string) => void;
  onSearch: () => void;
  theme: WeatherTheme;
};

export default function SearchBar({ value, onChange, onSearch, theme }: Props) {
  return (
    <View
      style={[
        s.container,
        {
          backgroundColor: theme.cardBg,
          borderColor: theme.cardBorder,
        },
      ]}
    >
      <Ionicons name="search" size={18} color={theme.textSecondary} style={s.leadingIcon} />
      <TextInput
        style={[s.input, { color: theme.textPrimary }]}
        placeholder="Search city..."
        placeholderTextColor={theme.textMuted}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSearch}
        returnKeyType="search"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChange("")}
          hitSlop={8}
          style={({ pressed }) => [s.clearBtn, pressed && { opacity: 0.6 }]}
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
        </Pressable>
      )}
      <Pressable
        onPress={onSearch}
        style={({ pressed }) => [
          s.goBtn,
          { backgroundColor: theme.pillActiveBg },
          pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
        ]}
        accessibilityLabel="Search"
      >
        <Ionicons name="arrow-forward" size={16} color={theme.textPrimary} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 6,
  },
  leadingIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 8,
  },
  clearBtn: {
    paddingHorizontal: 6,
  },
  goBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
