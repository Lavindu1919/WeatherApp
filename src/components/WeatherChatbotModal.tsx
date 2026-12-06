import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Animated,
  Easing,
  Platform,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { AirQualityData, WeatherData } from "../services/weatherApi";
import {
  generateWeatherReply,
  type ChatMessage,
} from "../services/weatherChatbot";
import type { SavedPlace } from "../utils/storage";
import { formatTemp, type WeatherTheme } from "../utils/weatherTheme";

type Props = {
  visible: boolean;
  onClose: () => void;
  city: string;
  weather: WeatherData | null;
  aqi: AirQualityData | null;
  unit: "C" | "F";
  theme: WeatherTheme;
  onSelectPlace: (place: SavedPlace) => void;
};

const QUICK_PROMPTS = [
  "Should I take an umbrella?",
  "What should I wear?",
  "Best time to go out?",
  "How is the air quality?",
  "Weekend forecast",
  "Weather in Tokyo",
];

function createWelcomeMessage(
  city: string,
  weather: WeatherData | null,
  unit: "C" | "F"
): ChatMessage {
  const short = city ? city.split(",")[0].trim() : "";
  const text = weather && short
    ? `Hi! I'm SkyBot. I'm synced with live conditions for ${short} (${formatTemp(
        weather.current.temperature_2m,
        unit
      )}°${unit}). Ask me about rain, outfits, air quality, or any other city!`
    : `Hi! I'm SkyBot. Ask me about the weather in any city (like "Weather in Tokyo"), or load a location on the dashboard for personalized advice.`;

  return {
    id: `welcome-${Date.now()}`,
    role: "assistant",
    text,
    timestamp: Date.now(),
  };
}

function AnimatedChatBubble({
  isUser,
  children,
}: {
  isUser: boolean;
  children: ReactNode;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [10, 0],
  });

  return (
    <Animated.View
      style={[
        s.msgRow,
        isUser ? s.msgRowUser : s.msgRowBot,
        { opacity: anim, transform: [{ translateY }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

function ThinkingDots({ color }: { color: string }) {
  const dots = useRef([
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]).current;

  useEffect(() => {
    const loops = dots.map((dot, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 160),
          Animated.timing(dot, {
            toValue: 1,
            duration: 320,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(dot, {
            toValue: 0.35,
            duration: 320,
            useNativeDriver: Platform.OS !== "web",
          }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);

  return (
    <View style={s.dotsRow}>
      {dots.map((opacity, idx) => (
        <Animated.View
          key={idx}
          style={[s.thinkingDot, { backgroundColor: color, opacity }]}
        />
      ))}
    </View>
  );
}

export default function WeatherChatbotModal({
  visible,
  onClose,
  city,
  weather,
  aqi,
  unit,
  theme,
  onSelectPlace,
}: Props) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(city, weather, unit),
  ]);

  useEffect(() => {
    if (visible) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [visible, messages.length]);

  const sendMessage = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || thinking) return;

    if (!promptText) setInput("");

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setThinking(true);

    try {
      const [reply] = await Promise.all([
        generateWeatherReply(text, { city, weather, aqi, unit }),
        new Promise((res) => setTimeout(res, 220)),
      ]);

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: reply.text,
        timestamp: Date.now(),
        suggestedPlace: reply.suggestedPlace,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setThinking(false);
    }
  };

  const resetChat = () => {
    setMessages([createWelcomeMessage(city, weather, unit)]);
  };

  const cityShort = city ? city.split(",")[0].trim() : "No city selected";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.backdrop}>
        <LinearGradient
          colors={theme.gradient}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={[
            s.sheet,
            {
              paddingTop: Math.max(insets.top + 10, 18),
              paddingBottom: Math.max(insets.bottom + 12, 16),
            },
          ]}
        >
          <KeyboardAvoidingView
            style={s.flex}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {/* Header */}
            <View style={[s.header, { borderBottomColor: "rgba(255,255,255,0.14)" }]}>
              <View style={s.headerLeft}>
                <View style={[s.botAvatar, { backgroundColor: theme.pillActiveBg, borderColor: theme.cardBorder }]}>
                  <Ionicons name="sparkles" size={18} color={theme.accent} />
                </View>
                <View>
                  <Text style={[s.title, { color: theme.textPrimary }]}>SkyBot</Text>
                  <Text style={[s.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                    {weather
                      ? `${cityShort} · ${formatTemp(weather.current.temperature_2m, unit)}°${unit}`
                      : "Weather Assistant"}
                  </Text>
                </View>
              </View>

              <View style={s.headerActions}>
                <Pressable
                  onPress={resetChat}
                  hitSlop={8}
                  style={({ pressed }) => [
                    s.headerBtn,
                    { backgroundColor: theme.pillBg, borderColor: theme.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  accessibilityLabel="Reset chat"
                >
                  <Ionicons name="refresh" size={16} color={theme.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={onClose}
                  hitSlop={8}
                  style={({ pressed }) => [
                    s.headerBtn,
                    { backgroundColor: theme.pillBg, borderColor: theme.cardBorder },
                    pressed && { opacity: 0.7 },
                  ]}
                  accessibilityLabel="Close chat"
                >
                  <Ionicons name="close" size={18} color={theme.textPrimary} />
                </Pressable>
              </View>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scrollRef}
              style={s.messagesWrap}
              contentContainerStyle={s.messagesContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <AnimatedChatBubble key={msg.id} isUser={isUser}>
                    <View
                      style={[
                        s.bubble,
                        isUser
                          ? [s.userBubble, { backgroundColor: "#FFFFFF" }]
                          : [
                              s.botBubble,
                              {
                                backgroundColor: "rgba(15, 23, 42, 0.42)",
                                borderColor: theme.cardBorder,
                              },
                            ],
                      ]}
                    >
                      <Text
                        style={[
                          s.msgText,
                          { color: isUser ? "#0F172A" : theme.textPrimary },
                        ]}
                      >
                        {msg.text}
                      </Text>

                      {msg.suggestedPlace && (
                        <Pressable
                          onPress={() => {
                            onSelectPlace(msg.suggestedPlace!);
                            onClose();
                          }}
                          style={({ pressed }) => [
                            s.actionChip,
                            {
                              backgroundColor: theme.pillActiveBg,
                              borderColor: theme.cardBorder,
                            },
                            pressed && { opacity: 0.75 },
                          ]}
                        >
                          <Ionicons name="location" size={13} color={theme.accent} />
                          <Text style={[s.actionChipText, { color: theme.textPrimary }]}>
                            Open {msg.suggestedPlace.name.split(",")[0]} on dashboard
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </AnimatedChatBubble>
                );
              })}

              {thinking && (
                <AnimatedChatBubble isUser={false}>
                  <View
                    style={[
                      s.bubble,
                      s.botBubble,
                      s.thinkingBubble,
                      {
                        backgroundColor: "rgba(15, 23, 42, 0.42)",
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  >
                    <ThinkingDots color={theme.textPrimary} />
                    <Text style={[s.thinkingText, { color: theme.textSecondary }]}>
                      Checking forecast...
                    </Text>
                  </View>
                </AnimatedChatBubble>
              )}
            </ScrollView>

            {/* Quick Prompt Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={s.promptsScroll}
              contentContainerStyle={s.promptsRow}
              keyboardShouldPersistTaps="handled"
            >
              {QUICK_PROMPTS.map((prompt) => (
                <Pressable
                  key={prompt}
                  onPress={() => sendMessage(prompt)}
                  style={({ pressed }) => [
                    s.promptChip,
                    {
                      backgroundColor: theme.cardBg,
                      borderColor: theme.cardBorder,
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text style={[s.promptText, { color: theme.textPrimary }]}>{prompt}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Input Bar */}
            <View
              style={[
                s.inputRow,
                {
                  backgroundColor: "rgba(15, 23, 42, 0.45)",
                  borderColor: theme.cardBorder,
                },
              ]}
            >
              <TextInput
                style={[s.input, { color: theme.textPrimary }]}
                placeholder="Ask SkyBot about weather, outfits, AQI..."
                placeholderTextColor={theme.textMuted}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={() => sendMessage()}
                returnKeyType="send"
              />
              <Pressable
                onPress={() => sendMessage()}
                disabled={!input.trim() || thinking}
                style={({ pressed }) => [
                  s.sendBtn,
                  {
                    backgroundColor: input.trim() ? "#FFFFFF" : theme.pillBg,
                  },
                  pressed && { opacity: 0.8 },
                ]}
                accessibilityLabel="Send message"
              >
                <Ionicons
                  name="arrow-up"
                  size={18}
                  color={input.trim() ? "#0F172A" : theme.textMuted}
                />
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    flex: 1,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  botAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 1,
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  messagesWrap: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: 16,
    gap: 12,
  },
  msgRow: {
    flexDirection: "row",
  },
  msgRowUser: {
    justifyContent: "flex-end",
  },
  msgRowBot: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "85%",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  userBubble: {
    borderBottomRightRadius: 6,
  },
  botBubble: {
    borderWidth: 1,
    borderBottomLeftRadius: 6,
  },
  msgText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: "500",
  },
  actionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  thinkingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  thinkingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  thinkingText: {
    fontSize: 13,
    fontWeight: "500",
  },
  promptsScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  promptsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  promptChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  promptText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    paddingVertical: 6,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
