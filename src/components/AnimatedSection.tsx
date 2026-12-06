import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, Platform, type ViewStyle } from "react-native";

type Props = {
  delay?: number;
  triggerKey?: string;
  style?: ViewStyle;
  children: ReactNode;
};

export default function AnimatedSection({
  delay = 0,
  triggerKey,
  style,
  children,
}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(18);

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 440,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);

    anim.start();
    return () => anim.stop();
  }, [delay, triggerKey, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
