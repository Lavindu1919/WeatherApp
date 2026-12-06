import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Pressable,
  Keyboard,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Location from "expo-location";

import SearchBar from "../components/SearchBar";
import CurrentWeather from "../components/CurrentWeather";
import HourlyForecast from "../components/HourlyForecast";
import DetailsGrid from "../components/DetailsGrid";
import AqiCard from "../components/AqiCard";
import ForecastItem from "../components/ForecastItem";
import GlassCard from "../components/GlassCard";
import WeatherBackdropEffects from "../components/WeatherBackdropEffects";
import WeatherChatbotModal from "../components/WeatherChatbotModal";
import AnimatedSection from "../components/AnimatedSection";

import {
  searchCity,
  searchCities,
  getWeather,
  getAirQuality,
  type GeoPlace,
  type WeatherData,
  type AirQualityData,
} from "../services/weatherApi";
import {
  getRecentPlaces,
  addRecentPlace,
  removeRecentPlace,
  saveUnit,
  loadUnit,
  saveLast,
  loadLast,
  saveWeatherCache,
  loadWeatherCache,
  type SavedPlace,
} from "../utils/storage";
import { scheduleRainAlert } from "../utils/notifications";
import { describeWeather } from "../utils/weatherCodes";
import { formatTemp, getWeatherTheme } from "../utils/weatherTheme";

const QUICK_CITIES = ["New York", "London", "Tokyo", "Paris"];

export default function Home() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [activePlace, setActivePlace] = useState<SavedPlace | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aqi, setAqi] = useState<AirQualityData | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"C" | "F">("C");
  const [recent, setRecent] = useState<SavedPlace[]>([]);
  const [suggestions, setSuggestions] = useState<GeoPlace[]>([]);
  const [showSticky, setShowSticky] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const skipSuggest = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const stickyAnim = useRef(new Animated.Value(0)).current;
  const fabPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(stickyAnim, {
      toValue: showSticky ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [showSticky, stickyAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(fabPulse, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(fabPulse, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [fabPulse]);

  useEffect(() => {
    loadUnit().then(setUnit);
    getRecentPlaces().then(setRecent);

    (async () => {
      const cached = await loadWeatherCache();
      if (cached) {
        setWeather(cached.weather);
        setAqi(cached.aqi);
        setActivePlace(cached.place);
        setUpdatedAt(cached.updatedAt);
        loadWeather(cached.place, true);
        return;
      }
      const last = await loadLast();
      if (last) {
        loadWeather(last);
      }
    })();
  }, []);

  useEffect(() => {
    if (weather && !loading) {
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 360,
        useNativeDriver: Platform.OS !== "web",
      }).start();
    }
  }, [weather, loading, fadeAnim]);

  useEffect(() => {
    if (skipSuggest.current) {
      skipSuggest.current = false;
      return;
    }
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const id = setTimeout(async () => {
      try {
        setSuggestions(await searchCities(query));
      } catch {}
    }, 350);
    return () => clearTimeout(id);
  }, [query]);

  const loadWeather = async (place: SavedPlace, silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError("");
      const [w, a] = await Promise.all([
        getWeather(place.lat, place.lon),
        getAirQuality(place.lat, place.lon).catch(() => null),
      ]);
      const now = Date.now();
      setWeather(w);
      setAqi(a);
      setActivePlace(place);
      setUpdatedAt(now);
      await saveLast(place);
      await saveWeatherCache({ place, weather: w, aqi: a, updatedAt: now });
      const updatedRecent = await addRecentPlace(place);
      setRecent(updatedRecent);

      if (place.isCurrentLocation) {
        scheduleRainAlert(w.daily.precipitation_probability_max[0] ?? 0, w.daily.time[0]);
      }
    } catch {
      if (!silent || !weather) {
        setError("Network error. Check your connection.");
      }
    } finally {
      setLoading(false);
    }
  };

  const searchAndLoad = async (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    Keyboard.dismiss();
    skipSuggest.current = true;
    setSuggestions([]);
    try {
      setLoading(true);
      setError("");
      const place = await searchCity(clean);
      if (!place) {
        setError(`No results found for "${clean}".`);
        setLoading(false);
        return;
      }
      setQuery(place.name);
      await loadWeather({
        lat: place.latitude,
        lon: place.longitude,
        name: `${place.name}, ${place.country}`,
      });
    } catch {
      setError("Network error. Check your connection.");
      setLoading(false);
    }
  };

  const onSearch = () => searchAndLoad(query);

  const pickPlace = async (p: GeoPlace) => {
    Keyboard.dismiss();
    skipSuggest.current = true;
    setSuggestions([]);
    setQuery(p.name);
    await loadWeather({
      lat: p.latitude,
      lon: p.longitude,
      name: `${p.name}, ${p.country}`,
    });
  };

  const handleRemoveRecent = async (place: SavedPlace) => {
    const updated = await removeRecentPlace(place.name);
    setRecent(updated);
  };

  const useMyLocation = async () => {
    Keyboard.dismiss();
    setSuggestions([]);
    try {
      setLoading(true);
      setError("");
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied.");
        setLoading(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = pos.coords;

      let resolvedName = "My location";
      try {
        const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (geo) {
          const locality = geo.city || geo.subregion || geo.region;
          const country = geo.country || geo.isoCountryCode;
          if (locality && country) resolvedName = `${locality}, ${country}`;
          else if (locality) resolvedName = locality;
        }
      } catch {
        // Fallback to "My location" if reverse geocoding is unavailable
      }

      await loadWeather({
        lat: latitude,
        lon: longitude,
        name: resolvedName,
        isCurrentLocation: true,
      });
    } catch {
      setError("Could not get your current location.");
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    if (!activePlace) return;
    setRefreshing(true);
    await loadWeather(activePlace, true);
    setRefreshing(false);
  };

  const toggleUnit = (nextUnit?: "C" | "F") => {
    const next = nextUnit ?? (unit === "C" ? "F" : "C");
    if (next === unit) return;
    setUnit(next);
    saveUnit(next);
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const shouldShow = y > 170;
    if (shouldShow !== showSticky) {
      setShowSticky(shouldShow);
    }
  };

  const days = weather
    ? weather.daily.time.map((t, i) => ({
        date: t,
        max: weather.daily.temperature_2m_max[i],
        min: weather.daily.temperature_2m_min[i],
        code: weather.daily.weather_code[i],
        rainChance: weather.daily.precipitation_probability_max?.[i] ?? 0,
        uvMax: weather.daily.uv_index_max?.[i],
        sunrise: weather.daily.sunrise?.[i],
        sunset: weather.daily.sunset?.[i],
      }))
    : [];

  const weekMin = days.length ? Math.min(...days.map((d) => d.min)) : 0;
  const weekMax = days.length ? Math.max(...days.map((d) => d.max)) : 1;

  const isDay = weather ? weather.current.is_day === 1 : true;
  const theme = getWeatherTheme(weather?.current.weather_code, isDay);
  const city = activePlace?.name ?? "";
  const activeCityShort = city.split(",")[0].trim();
  const stickyDesc = weather
    ? describeWeather(weather.current.weather_code, isDay)
    : null;
  const animKey = `${city}-${updatedAt ?? 0}`;
  const stickyTranslateY = stickyAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-10, 0],
  });
  const fabScale = fabPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.18],
  });

  return (
    <LinearGradient
      colors={theme.gradient}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={s.root}
    >
      {/* Decorative atmospheric glow orbs & subtle animated weather effects */}
      <View
        pointerEvents="none"
        style={[s.orbTop, { backgroundColor: theme.orbPrimary }]}
      />
      <View
        pointerEvents="none"
        style={[s.orbBottom, { backgroundColor: theme.orbSecondary }]}
      />
      <WeatherBackdropEffects code={weather?.current.weather_code} isDay={isDay} />

      <View
        style={[
          s.inner,
          {
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: insets.bottom,
          },
        ]}
      >
        {/* Top Search & Action Controls */}
        <View style={s.topBar}>
          <SearchBar value={query} onChange={setQuery} onSearch={onSearch} theme={theme} />

          <Pressable
            onPress={useMyLocation}
            style={({ pressed }) => [
              s.iconAction,
              {
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
              },
              pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
            ]}
            accessibilityLabel="Use my location"
          >
            <Ionicons name="locate" size={20} color={theme.textPrimary} />
          </Pressable>

          <View
            style={[
              s.unitPill,
              {
                backgroundColor: theme.cardBg,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            {(["C", "F"] as const).map((u) => {
              const active = unit === u;
              return (
                <Pressable
                  key={u}
                  onPress={() => toggleUnit(u)}
                  style={[
                    s.unitOption,
                    active && { backgroundColor: theme.pillActiveBg },
                  ]}
                >
                  <Text
                    style={[
                      s.unitText,
                      { color: active ? theme.textPrimary : theme.textMuted },
                    ]}
                  >
                    °{u}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Autocomplete Dropdown */}
        {suggestions.length > 0 && (
          <View style={[s.dropdown, { borderColor: theme.cardBorder }]}>
            {suggestions.map((p, idx) => (
              <Pressable
                key={p.id}
                onPress={() => pickPlace(p)}
                style={({ pressed }) => [
                  s.suggestionRow,
                  idx < suggestions.length - 1 && s.suggestionBorder,
                  pressed && { backgroundColor: "rgba(255,255,255,0.1)" },
                ]}
              >
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={theme.accent}
                  style={{ marginRight: 10 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.suggestionName}>{p.name}</Text>
                  <Text style={s.suggestionMeta} numberOfLines={1}>
                    {p.admin1 ? `${p.admin1}, ` : ""}
                    {p.country}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.45)" />
              </Pressable>
            ))}
          </View>
        )}

        {/* Recent Cities */}
        {recent.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.chipsScroll}
            contentContainerStyle={s.chipsRow}
          >
            {recent.map((place) => {
              const short = place.name.split(",")[0].trim();
              const isActive = short.toLowerCase() === activeCityShort.toLowerCase();
              return (
                <Pressable
                  key={place.name}
                  onPress={() => {
                    setQuery(short);
                    loadWeather(place);
                  }}
                  onLongPress={() => handleRemoveRecent(place)}
                  style={({ pressed }) => [
                    s.chip,
                    {
                      backgroundColor: isActive ? theme.pillActiveBg : theme.pillBg,
                      borderColor: isActive ? "rgba(255,255,255,0.4)" : theme.cardBorder,
                    },
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Ionicons
                    name={isActive ? "location" : "time-outline"}
                    size={12}
                    color={isActive ? theme.textPrimary : theme.textSecondary}
                  />
                  <Text
                    style={[
                      s.chipText,
                      { color: isActive ? theme.textPrimary : theme.textSecondary },
                    ]}
                  >
                    {short}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Sticky Compact Weather Summary on Scroll */}
        {showSticky && weather && stickyDesc && !loading && (
          <Animated.View
            style={[
              s.stickyBar,
              {
                backgroundColor: "rgba(15, 23, 42, 0.55)",
                borderColor: theme.cardBorder,
                opacity: stickyAnim,
                transform: [{ translateY: stickyTranslateY }],
              },
            ]}
          >
            <View style={s.stickyLeft}>
              <Ionicons name={stickyDesc.ionicon} size={18} color={stickyDesc.iconColor} />
              <Text style={[s.stickyCity, { color: theme.textPrimary }]} numberOfLines={1}>
                {activeCityShort}
              </Text>
            </View>
            <Text style={[s.stickyTemp, { color: theme.textPrimary }]}>
              {formatTemp(weather.current.temperature_2m, unit)}°{unit} · {stickyDesc.label}
            </Text>
          </Animated.View>
        )}

        {/* Error Banner */}
        {!!error && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#FCA5A5" />
            <Text style={s.errorText}>{error}</Text>
            <Pressable onPress={() => setError("")} hitSlop={8}>
              <Ionicons name="close" size={16} color="#FCA5A5" />
            </Pressable>
          </View>
        )}

        {/* Loading State */}
        {loading && (
          <View style={s.centerState}>
            <View
              style={[
                s.loadingCard,
                { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}
            >
              <ActivityIndicator size="large" color="#FFFFFF" />
              <Text style={[s.loadingText, { color: theme.textSecondary }]}>
                Fetching latest forecast...
              </Text>
            </View>
          </View>
        )}

        {/* Welcome / Empty State */}
        {!weather && !loading && (
          <ScrollView
            contentContainerStyle={s.emptyWrap}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                s.emptyCard,
                { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
              ]}
            >
              <View style={[s.emptyIconCircle, { backgroundColor: theme.pillBg }]}>
                <Ionicons name="partly-sunny" size={48} color="#FDE047" />
              </View>
              <Text style={[s.emptyTitle, { color: theme.textPrimary }]}>
                Check the Sky
              </Text>
              <Text style={[s.emptySub, { color: theme.textSecondary }]}>
                Search any city worldwide or use GPS for live conditions, hourly trends, and air quality.
              </Text>

              <Pressable
                onPress={useMyLocation}
                style={({ pressed }) => [
                  s.primaryCta,
                  pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                ]}
              >
                <Ionicons name="navigate" size={16} color="#0F172A" />
                <Text style={s.primaryCtaText}>Use Current Location</Text>
              </Pressable>

              <Text style={[s.quickLabel, { color: theme.textMuted }]}>
                POPULAR CITIES
              </Text>
              <View style={s.quickGrid}>
                {QUICK_CITIES.map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => searchAndLoad(q)}
                    style={({ pressed }) => [
                      s.quickChip,
                      {
                        backgroundColor: theme.pillBg,
                        borderColor: theme.cardBorder,
                      },
                      pressed && { opacity: 0.75 },
                    ]}
                  >
                    <Text style={[s.quickChipText, { color: theme.textPrimary }]}>
                      {q}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>
        )}

        {/* Weather Dashboard */}
        {weather && !loading && (
          <Animated.ScrollView
            style={{ opacity: fadeAnim }}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#FFFFFF"
                colors={["#FFFFFF"]}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.scrollContent}
          >
            <AnimatedSection delay={0} triggerKey={animKey}>
              <CurrentWeather
                city={city}
                isCurrentLocation={activePlace?.isCurrentLocation}
                updatedAt={updatedAt}
                current={weather.current}
                daily={weather.daily}
                unit={unit}
                theme={theme}
              />
            </AnimatedSection>

            <AnimatedSection delay={70} triggerKey={animKey}>
              <HourlyForecast weather={weather} unit={unit} theme={theme} />
            </AnimatedSection>

            <AnimatedSection delay={140} triggerKey={animKey}>
              <DetailsGrid weather={weather} unit={unit} theme={theme} />
            </AnimatedSection>

            <AnimatedSection delay={210} triggerKey={animKey}>
              <AqiCard aqi={aqi} theme={theme} />
            </AnimatedSection>

            <AnimatedSection delay={280} triggerKey={animKey}>
              <GlassCard title="7-Day Forecast · Tap a day" icon="calendar-outline" theme={theme}>
                {days.map((d, idx) => (
                  <ForecastItem
                    key={d.date}
                    date={d.date}
                    max={d.max}
                    min={d.min}
                    code={d.code}
                    rainChance={d.rainChance}
                    uvMax={d.uvMax}
                    sunrise={d.sunrise}
                    sunset={d.sunset}
                    weekMin={weekMin}
                    weekMax={weekMax}
                    isToday={idx === 0}
                    isLast={idx === days.length - 1}
                    unit={unit}
                    theme={theme}
                  />
                ))}
              </GlassCard>
            </AnimatedSection>

            <Text style={[s.footer, { color: theme.textMuted }]}>
              Powered by Open-Meteo · Pull down to refresh
            </Text>
          </Animated.ScrollView>
        )}
      </View>

      {/* Floating SkyBot Assistant Trigger */}
      <Pressable
        onPress={() => setChatOpen(true)}
        style={({ pressed }) => [
          s.chatFab,
          {
            bottom: Math.max(insets.bottom + 20, 22),
            borderColor: theme.cardBorder,
          },
          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        ]}
        accessibilityLabel="Open SkyBot weather assistant"
      >
        <Animated.View style={{ transform: [{ scale: fabScale }] }}>
          <Ionicons name="sparkles" size={18} color="#0F172A" />
        </Animated.View>
        <Text style={s.chatFabText}>Ask SkyBot</Text>
      </Pressable>

      <WeatherChatbotModal
        visible={chatOpen}
        onClose={() => setChatOpen(false)}
        city={city}
        weather={weather}
        aqi={aqi}
        unit={unit}
        theme={theme}
        onSelectPlace={(place) => {
          setQuery(place.name.split(",")[0]);
          loadWeather(place);
        }}
      />
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    position: "relative",
  },
  orbTop: {
    position: "absolute",
    top: -80,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbBottom: {
    position: "absolute",
    bottom: -90,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 18,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconAction: {
    width: 46,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unitPill: {
    flexDirection: "row",
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    alignItems: "center",
  },
  unitOption: {
    paddingHorizontal: 10,
    height: "100%",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  unitText: {
    fontSize: 13,
    fontWeight: "700",
  },
  dropdown: {
    marginTop: 8,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: "rgba(15, 23, 42, 0.92)",
    overflow: "hidden",
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  suggestionName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  suggestionMeta: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
    marginTop: 1,
  },
  chipsScroll: {
    flexGrow: 0,
    marginTop: 10,
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  stickyBar: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  stickyLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  stickyCity: {
    fontSize: 14,
    fontWeight: "700",
  },
  stickyTemp: {
    fontSize: 13,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "rgba(127, 29, 29, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.4)",
  },
  errorText: {
    flex: 1,
    color: "#FECACA",
    fontSize: 13,
    fontWeight: "500",
  },
  centerState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    paddingHorizontal: 28,
    paddingVertical: 24,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: "500",
  },
  emptyWrap: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 24,
  },
  emptyCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
  },
  emptyIconCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  emptySub: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  primaryCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  primaryCtaText: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "700",
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 26,
    marginBottom: 10,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  scrollContent: {
    paddingBottom: 92,
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    marginTop: 6,
    marginBottom: 12,
  },
  chatFab: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  chatFabText: {
    color: "#0F172A",
    fontSize: 14,
    fontWeight: "700",
  },
});
