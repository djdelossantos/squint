import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View
} from "react-native";

type LaunchSplashProps = {
  onFinish: () => void;
};

export function LaunchSplash({ onFinish }: LaunchSplashProps) {
  const progress = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: 1700,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: false
      }),
      Animated.delay(250),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 350,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true
      })
    ]).start(() => {
      onFinish();
    });
  }, [onFinish, opacity, progress]);

  const widthInterpolation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"]
  });

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <View style={styles.centerBlock}>
        <Text style={styles.logo}>SQUINT</Text>

        <View style={styles.loadingTrack}>
          <Animated.View style={[styles.loadingFill, { width: widthInterpolation }]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#6366F1",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100
  },
  centerBlock: {
    width: "52%",
    alignItems: "center",
    gap: 18
  },
  logo: {
    color: "#1E3A8A",
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: 5
  },
  loadingTrack: {
    width: "100%",
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.28)",
    overflow: "hidden"
  },
  loadingFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#C7D2FE"
  }
});
