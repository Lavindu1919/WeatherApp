import { useEffect, useRef } from "react";
import { View, Animated, Easing, Platform, StyleSheet } from "react-native";

type Props = {
  code?: number;
  isDay: boolean;
};

const PARTICLES = [
  { left: "8%", delay: 0, duration: 2400, size: 3 },
  { left: "18%", delay: 600, duration: 2800, size: 2.5 },
  { left: "29%", delay: 1100, duration: 2200, size: 3.5 },
  { left: "41%", delay: 300, duration: 2600, size: 2.5 },
  { left: "54%", delay: 900, duration: 2300, size: 3 },
  { left: "66%", delay: 200, duration: 2900, size: 2.5 },
  { left: "77%", delay: 1300, duration: 2500, size: 3.5 },
  { left: "89%", delay: 750, duration: 2700, size: 3 },
] as const;

const STARS = [
  { top: "9%", left: "14%", size: 2.5, delay: 0 },
  { top: "14%", left: "76%", size: 3, delay: 500 },
  { top: "21%", left: "34%", size: 2, delay: 900 },
  { top: "17%", left: "88%", size: 2.5, delay: 300 },
  { top: "28%", left: "11%", size: 2, delay: 1200 },
  { top: "26%", left: "62%", size: 3, delay: 700 },
  { top: "34%", left: "82%", size: 2, delay: 1000 },
] as const;

export default function WeatherBackdropEffects({ code, isDay }: Props) {
  const isRain =
    code !== undefined &&
    ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95);
  const isSnow =
    code !== undefined &&
    ((code >= 71 && code <= 77) || (code >= 85 && code <= 86));
  const isNightStars = !isDay && (code === undefined || code <= 2);
  const isCloudy = code !== undefined && (code >= 1 && code <= 48);
  const isSunnyDay = isDay && code === 0;

  const anims = useRef(PARTICLES.map(() => new Animated.Value(0))).current;
  const starAnims = useRef(STARS.map(() => new Animated.Value(0.35))).current;
  const sunPulse = useRef(new Animated.Value(0)).current;
  const cloudDrift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRain && !isSnow) return;
    const loops = anims.map((val, idx) => {
      val.setValue(0);
      const { duration, delay } = PARTICLES[idx];
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: isSnow ? duration * 1.9 : duration * 0.75,
            easing: Easing.linear,
            useNativeDriver: Platform.OS !== "web",
          }),
        ])
      );
    });
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isRain, isSnow, anims]);

  useEffect(() => {
    if (!isNightStars) return;
    const loops = starAnims.map((val, idx) => {
      val.setValue(0.35);
      return Animated.loop(
        Animated.sequence([
          Animated.delay(STARS[idx].delay),
          Animated.timing(val, {
            toValue: 0.95,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(val, {
            toValue: 0.3,
            duration: 1800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
        ])
      );
    });
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isNightStars, starAnims]);

  useEffect(() => {
    if (!isSunnyDay) return;
    sunPulse.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sunPulse, {
          toValue: 1,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(sunPulse, {
          toValue: 0,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isSunnyDay, sunPulse]);

  useEffect(() => {
    if (!isCloudy) return;
    cloudDrift.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudDrift, {
          toValue: 1,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(cloudDrift, {
          toValue: 0,
          duration: 7000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== "web",
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isCloudy, cloudDrift]);

  if (isRain || isSnow) {
    return (
      <View pointerEvents="none" style={s.layer}>
        {PARTICLES.map((p, idx) => {
          const translateY = anims[idx].interpolate({
            inputRange: [0, 1],
            outputRange: [-30, 520],
          });
          const opacity = anims[idx].interpolate({
            inputRange: [0, 0.15, 0.85, 1],
            outputRange: [0, isRain ? 0.35 : 0.6, isRain ? 0.3 : 0.5, 0],
          });

          return (
            <Animated.View
              key={p.left}
              style={[
                isRain ? s.rainStreak : s.snowFlake,
                {
                  left: p.left,
                  opacity,
                  transform: [{ translateY }],
                  ...(isSnow
                    ? { width: p.size * 2, height: p.size * 2, borderRadius: p.size }
                    : {}),
                },
              ]}
            />
          );
        })}
      </View>
    );
  }

  if (isNightStars) {
    return (
      <View pointerEvents="none" style={s.layer}>
        {STARS.map((star, idx) => (
          <Animated.View
            key={`${star.top}-${star.left}`}
            style={[
              s.star,
              {
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                borderRadius: star.size / 2,
                opacity: starAnims[idx],
              },
            ]}
          />
        ))}
      </View>
    );
  }

  if (isSunnyDay) {
    const scale = sunPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.18],
    });
    const opacity = sunPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.16, 0.28],
    });
    return (
      <View pointerEvents="none" style={s.layer}>
        <Animated.View
          style={[
            s.sunAura,
            { opacity, transform: [{ scale }] },
          ]}
        />
      </View>
    );
  }

  if (isCloudy) {
    const translateX1 = cloudDrift.interpolate({
      inputRange: [0, 1],
      outputRange: [-18, 22],
    });
    const translateX2 = cloudDrift.interpolate({
      inputRange: [0, 1],
      outputRange: [20, -16],
    });
    return (
      <View pointerEvents="none" style={s.layer}>
        <Animated.View style={[s.cloudWispTop, { transform: [{ translateX: translateX1 }] }]} />
        <Animated.View style={[s.cloudWispMid, { transform: [{ translateX: translateX2 }] }]} />
      </View>
    );
  }

  return null;
}

const s = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: "hidden",
  },
  rainStreak: {
    position: "absolute",
    top: 0,
    width: 1.5,
    height: 22,
    borderRadius: 1,
    backgroundColor: "rgba(186, 230, 253, 0.75)",
  },
  snowFlake: {
    position: "absolute",
    top: 0,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
  },
  star: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
  },
  sunAura: {
    position: "absolute",
    top: 36,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(253, 224, 71, 0.55)",
  },
  cloudWispTop: {
    position: "absolute",
    top: 70,
    left: -30,
    width: 210,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  cloudWispMid: {
    position: "absolute",
    top: 165,
    right: -25,
    width: 190,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
  },
});
