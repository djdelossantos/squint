import { Pressable, StyleSheet, Text, View } from "react-native";

import { RADIUS_OPTIONS_METERS } from "@/config/presets";
import { formatRadius } from "@/lib/geo";

type RadiusSelectorProps = {
  selectedRadius: number;
  onSelect: (radius: number) => void;
};

export function RadiusSelector({
  selectedRadius,
  onSelect
}: RadiusSelectorProps) {
  return (
    <View style={styles.container}>
      {RADIUS_OPTIONS_METERS.map((radius) => {
        const active = radius === selectedRadius;

        return (
          <Pressable
            key={radius}
            onPress={() => onSelect(radius)}
            style={[styles.pill, active && styles.pillActive]}
          >
            <Text style={[styles.pillText, active && styles.pillTextActive]}>
              {formatRadius(radius)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D6DAF8",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  pillActive: {
    backgroundColor: "#6366F1",
    borderColor: "#6366F1"
  },
  pillText: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "600"
  },
  pillTextActive: {
    color: "#FFFFFF"
  }
});
