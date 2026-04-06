import BottomSheet, { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { RefObject } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { DestinationSearch } from "@/components/DestinationSearch";
import { RadiusSelector } from "@/components/RadiusSelector";
import { Coordinates, Destination } from "@/types/domain";

type TripBottomSheetProps = {
  animatedIndex: Animated.SharedValue<number>;
  bottomSheetRef: RefObject<BottomSheet | null>;
  countryCode?: string | null;
  currentLocation?: Coordinates | null;
  isTracking: boolean;
  onChange: (index: number) => void;
  onClearDestination: () => void;
  onFocusSearch: () => void;
  onPreviewAlarm: () => void;
  onSelectDestination: (destination: Destination) => void;
  onStartTracking: () => void;
  onStopTracking: () => void;
  panelMode: "hidden" | "half" | "full";
  radiusMeters: number;
  selectedDestination: Destination | null;
  setRadiusMeters: (radius: number) => void;
  snapPoints: string[];
};

export function TripBottomSheet({
  animatedIndex,
  bottomSheetRef,
  countryCode,
  currentLocation,
  isTracking,
  onChange,
  onClearDestination,
  onFocusSearch,
  onPreviewAlarm,
  onSelectDestination,
  onStartTracking,
  onStopTracking,
  panelMode,
  radiusMeters,
  selectedDestination,
  setRadiusMeters,
  snapPoints
}: TripBottomSheetProps) {
  const primaryActionLabel = isTracking ? "Stop" : "Start";
  const primaryActionStyle = isTracking ? styles.stopButton : styles.primaryButton;
  const primaryActionTextStyle = isTracking ? styles.stopButtonText : styles.primaryButtonText;
  const primaryAction = isTracking ? onStopTracking : onStartTracking;

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={1}
      snapPoints={snapPoints}
      animatedIndex={animatedIndex}
      onChange={onChange}
      animateOnMount
      enableOverDrag={false}
      enableContentPanningGesture
      enableHandlePanningGesture
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      handleIndicatorStyle={styles.sheetIndicator}
      handleStyle={styles.sheetHandle}
      backgroundStyle={styles.sheetBackground}
    >
      <BottomSheetScrollView
        style={styles.panelScroll}
        contentContainerStyle={styles.panelScrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        {isTracking && panelMode === "hidden" ? (
          <View style={styles.focusActionWrap}>
            <Pressable style={styles.stopButton} onPress={onStopTracking}>
              <Text style={styles.stopButtonText}>Stop</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.section}>
          <DestinationSearch
            countryCode={countryCode}
            currentLocation={currentLocation}
            onClearSelection={onClearDestination}
            onFocus={onFocusSearch}
            selectedDestination={selectedDestination}
            onSelect={onSelectDestination}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert radius</Text>
          <Text style={styles.sectionBody}>
            Pick how early Squint should wake you up before your dropoff point.
          </Text>
          <RadiusSelector
            selectedRadius={radiusMeters}
            onSelect={setRadiusMeters}
          />
        </View>

        <View style={styles.actions}>
          <Pressable style={primaryActionStyle} onPress={primaryAction}>
            <Text style={primaryActionTextStyle}>{primaryActionLabel}</Text>
          </Pressable>

          <View style={styles.previewRow}>
            <Pressable style={styles.ghostButton} onPress={onPreviewAlarm}>
              <Text style={styles.ghostButtonText}>Preview alarm</Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30
  },
  sheetHandle: {
    paddingTop: 12
  },
  sheetIndicator: {
    width: 54,
    height: 6,
    borderRadius: 999,
    backgroundColor: "#CBD5E1"
  },
  panelScroll: {
    flex: 1
  },
  panelScrollContent: {
    gap: 16,
    paddingTop: 4,
    paddingHorizontal: 14,
    paddingBottom: 24
  },
  section: {
    gap: 12
  },
  sectionTitle: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "800"
  },
  sectionBody: {
    color: "#6B7280",
    fontSize: 14,
    lineHeight: 22
  },
  focusActionWrap: {
    marginBottom: 8
  },
  actions: {
    gap: 12,
    paddingBottom: 6
  },
  primaryButton: {
    borderRadius: 18,
    backgroundColor: "#6366F1",
    paddingVertical: 16,
    alignItems: "center"
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800"
  },
  stopButton: {
    borderRadius: 18,
    backgroundColor: "#6B7280",
    paddingVertical: 16,
    alignItems: "center"
  },
  stopButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800"
  },
  ghostButton: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D6DAF8",
    paddingVertical: 16,
    alignItems: "center",
    backgroundColor: "#F8FAFC"
  },
  ghostButtonText: {
    color: "#475569",
    fontSize: 13,
    fontWeight: "700"
  },
  previewRow: {
    marginTop: 2
  }
});
