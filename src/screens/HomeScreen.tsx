import { MaterialIcons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useEffect, useMemo, useRef, useState } from "react";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue
} from "react-native-reanimated";
import {
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View
} from "react-native";

import BottomSheet from "@gorhom/bottom-sheet";
import { TripBottomSheet } from "@/components/TripBottomSheet";
import { TripMap } from "@/components/TripMap";
import { DEFAULT_RADIUS_METERS } from "@/config/presets";
import {
  distanceInMeters,
  formatDistance,
  formatEta,
  formatMinutesDelta,
  formatRadius,
  formatTravelTime
} from "@/lib/geo";
import { triggerDropoffAlarm } from "@/services/alerts/alarmService";
import {
  getCountryCodeFromCoordinates,
  getCurrentCoordinates,
  requestTrackingPermissions,
  startTracking,
  stopTracking,
  watchCurrentCoordinates
} from "@/services/location/locationTracker";
import { getRoutePath } from "@/services/routing/routeService";
import { Coordinates, Destination, RouteDetails, TrackingSession } from "@/types/domain";

type PanelMode = "hidden" | "half" | "full";

export default function HomeScreen() {
  const { height: windowHeight } = useWindowDimensions();
  const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);
  const [radiusMeters, setRadiusMeters] = useState(DEFAULT_RADIUS_METERS);
  const [routeCoordinates, setRouteCoordinates] = useState<Coordinates[]>([]);
  const [routeSegments, setRouteSegments] = useState<RouteDetails["segments"]>([]);
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [trackingSession, setTrackingSession] = useState<TrackingSession | null>(null);
  const [currentCountryCode, setCurrentCountryCode] = useState<string | null>("ph");
  const [panelMode, setPanelMode] = useState<PanelMode>("half");
  const [recenterRequestId, setRecenterRequestId] = useState(0);

  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["15%", "52%", "88%"], []);
  const animatedSheetIndex = useSharedValue(1);

  const recenterFabStyle = useAnimatedStyle(() => {
    const bottom = interpolate(
      animatedSheetIndex.value,
      [0, 1, 2],
      [windowHeight * 0.15 + 20, windowHeight * 0.52 + 20, -100],
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      animatedSheetIndex.value,
      [0, 1, 1.7, 2],
      [1, 1, 0.35, 0],
      Extrapolation.CLAMP
    );

    const scale = interpolate(
      animatedSheetIndex.value,
      [0, 1, 2],
      [1, 1, 0.85],
      Extrapolation.CLAMP
    );

    return {
      bottom,
      opacity,
      transform: [{ scale }]
    };
  });

  const currentDistance = useMemo(() => {
    if (routeDetails?.distanceMeters !== null && routeDetails?.distanceMeters !== undefined) {
      return Math.round(routeDetails.distanceMeters);
    }

    if (!currentLocation || !selectedDestination) {
      return null;
    }

    return Math.round(
      distanceInMeters(currentLocation, selectedDestination.coordinates)
    );
  }, [currentLocation, selectedDestination]);

  useEffect(() => {
    void refreshCurrentLocation(true);
  }, []);

  useEffect(() => {
    if (!currentLocation || !selectedDestination) {
      setRouteCoordinates([]);
      setRouteSegments([]);
      setRouteDetails(null);
      return;
    }

    let active = true;

    void getRoutePath(currentLocation, selectedDestination.coordinates)
      .then((route) => {
        if (!active) {
          return;
        }

        if (route) {
          setRouteCoordinates(route.coordinates);
          setRouteSegments(route.segments);
          setRouteDetails(route);
          return;
        }

        setRouteSegments([]);
        setRouteDetails(null);
        setRouteCoordinates([currentLocation, selectedDestination.coordinates]);
      })
      .catch((error) => {
        console.warn(error);
        if (active) {
          setRouteSegments([]);
          setRouteDetails(null);
          setRouteCoordinates([currentLocation, selectedDestination.coordinates]);
        }
      });

    return () => {
      active = false;
    };
  }, [currentLocation, selectedDestination]);

  useEffect(() => {
    if (!trackingSession) {
      return;
    }

    let active = true;
    let subscription: Awaited<ReturnType<typeof watchCurrentCoordinates>> | null = null;

    void watchCurrentCoordinates((coordinates) => {
      if (!active) {
        return;
      }

      setCurrentLocation(coordinates);
    }).then((nextSubscription) => {
      if (!active) {
        nextSubscription?.remove();
        return;
      }

      subscription = nextSubscription;
    });

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [trackingSession]);

  async function refreshCurrentLocation(showErrors = false) {
    try {
      const nextLocation = await getCurrentCoordinates(true);
      setCurrentLocation(nextLocation);
      setRecenterRequestId((value) => value + 1);

      if (nextLocation) {
        void getCountryCodeFromCoordinates(nextLocation).then((countryCode) => {
          setCurrentCountryCode(countryCode ?? "ph");
        });
      }

      if (!nextLocation && showErrors) {
        Alert.alert(
          "Location unavailable",
          "Allow location access so Squint can center the map on your current position."
        );
      }
    } catch (error) {
      console.warn(error);
      if (showErrors) {
        Alert.alert(
          "Location unavailable",
          "Allow location access so Squint can center the map on your current position."
        );
      }
    }
  }

  async function handleStartTracking() {
    if (!selectedDestination) {
      Alert.alert("Choose a destination", "Set your dropoff point first.");
      return;
    }

    const permissionResult = await requestTrackingPermissions();
    if (!permissionResult.granted) {
      Alert.alert("Permissions needed", permissionResult.reason);
      return;
    }

    await refreshCurrentLocation();
    if (permissionResult.backgroundGranted) {
      const session = await startTracking(selectedDestination, radiusMeters);
      setTrackingSession(session);
    } else {
      setTrackingSession({
        destination: selectedDestination,
        radiusMeters,
        startedAt: new Date().toISOString()
      });
      Alert.alert(
        "Preview mode enabled",
        "Squint started a foreground preview. Full background wake-up alerts need a development build."
      );
    }
    bottomSheetRef.current?.snapToIndex(0);
  }

  async function handleStopTracking() {
    await stopTracking();
    setTrackingSession(null);
  }

  function handleClearDestination() {
    setSelectedDestination(null);
    setRouteCoordinates([]);
    setRouteSegments([]);
    setRouteDetails(null);
  }

  async function handlePreviewAlarm() {
    if (!selectedDestination) {
      Alert.alert("No destination selected", "Choose a destination to preview the alarm.");
      return;
    }

    await triggerDropoffAlarm(selectedDestination.label, radiusMeters);
    if (Constants.appOwnership !== "expo") {
      Alert.alert("Alarm preview", `Previewed alarm for ${selectedDestination.label}.`);
    }
  }

  function handleMapLongPress(coordinates: Coordinates) {
    const destination: Destination = {
      id: `map-${coordinates.latitude}-${coordinates.longitude}`,
      label: "Pinned destination",
      subtitle: "Selected from the map",
      coordinates
    };

    setSelectedDestination(destination);
    bottomSheetRef.current?.snapToIndex(1);
  }

  function handleSheetChange(index: number) {
    if (index <= 0) {
      setPanelMode("hidden");
      return;
    }

    if (index === 1) {
      setPanelMode("half");
      return;
    }

    setPanelMode("full");
  }

  const tripHudVisible = Boolean(trackingSession && selectedDestination);
  const distanceLabel = currentDistance !== null ? formatDistance(currentDistance) : "Locating...";
  const etaLabel = routeDetails?.durationSeconds
    ? formatEta(routeDetails.durationSeconds)
    : "Updating...";
  const travelTimeLabel = routeDetails?.durationSeconds
    ? formatTravelTime(routeDetails.durationSeconds)
    : "Updating...";
  const trafficDelaySeconds =
    routeDetails?.durationSeconds && routeDetails?.typicalDurationSeconds
      ? routeDetails.durationSeconds - routeDetails.typicalDurationSeconds
      : null;
  const trafficSeverity = trafficDelaySeconds === null
    ? null
    : trafficDelaySeconds <= 120
      ? {
          label: "Light traffic",
          color: "#22C55E"
        }
      : trafficDelaySeconds <= 420
        ? {
            label: "Moderate traffic",
            color: "#F59E0B"
          }
        : {
            label: "Heavy traffic",
            color: "#EF4444"
          };
  const trafficDeltaLabel = trafficDelaySeconds !== null
    ? trafficDelaySeconds > 60
      ? `+${formatMinutesDelta(trafficDelaySeconds)} vs usual`
      : trafficDelaySeconds < -60
        ? `${formatMinutesDelta(trafficDelaySeconds)} faster than usual`
        : "Close to usual conditions"
    : "Traffic data is updating";

  return (
    <SafeAreaView style={styles.safeArea}>
      <TripMap
        currentLocation={currentLocation}
        destination={selectedDestination}
        radiusMeters={radiusMeters}
        routeCoordinates={routeCoordinates}
        routeSegments={routeSegments}
        recenterRequestId={recenterRequestId}
        onLongPress={handleMapLongPress}
      />

      <View style={styles.topBar}>
        <Text style={styles.logoText}>SQUINT</Text>
      </View>

      {tripHudVisible ? (
        <View style={styles.tripHud}>
          <Text style={styles.tripHudTitle}>{selectedDestination?.label}</Text>
          <View style={styles.trafficRow}>
            <View
              style={[
                styles.trafficPill,
                trafficSeverity
                  ? { backgroundColor: `${trafficSeverity.color}22`, borderColor: `${trafficSeverity.color}55` }
                  : styles.trafficPillNeutral
              ]}
            >
              <View
                style={[
                  styles.trafficDot,
                  { backgroundColor: trafficSeverity?.color ?? "#94A3B8" }
                ]}
              />
              <Text
                style={[
                  styles.trafficPillText,
                  { color: trafficSeverity?.color ?? "#CBD5E1" }
                ]}
              >
                {trafficSeverity?.label ?? "Traffic updating"}
              </Text>
            </View>
            <Text style={styles.trafficDeltaText}>{trafficDeltaLabel}</Text>
          </View>
          <View style={styles.tripHudStats}>
            <View style={styles.tripHudStat}>
              <Text style={styles.tripHudLabel}>Distance</Text>
              <Text style={styles.tripHudValue}>{distanceLabel}</Text>
            </View>
            <View style={styles.tripHudDivider} />
            <View style={styles.tripHudStat}>
              <Text style={styles.tripHudLabel}>ETA</Text>
              <Text style={styles.tripHudValue}>{etaLabel}</Text>
            </View>
            <View style={styles.tripHudDivider} />
            <View style={styles.tripHudStat}>
              <Text style={styles.tripHudLabel}>Travel</Text>
              <Text style={styles.tripHudValue}>{travelTimeLabel}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <Animated.View style={[styles.recenterFab, recenterFabStyle]}>
        <Pressable
          style={styles.recenterFabButton}
          onPress={() => refreshCurrentLocation(true)}
        >
          <MaterialIcons name="my-location" size={22} color="#1E3A8A" />
        </Pressable>
      </Animated.View>

      <TripBottomSheet
        animatedIndex={animatedSheetIndex}
        bottomSheetRef={bottomSheetRef}
        countryCode={currentCountryCode}
        currentLocation={currentLocation}
        isTracking={Boolean(trackingSession)}
        onChange={handleSheetChange}
        onClearDestination={handleClearDestination}
        onFocusSearch={() => bottomSheetRef.current?.snapToIndex(2)}
        onPreviewAlarm={handlePreviewAlarm}
        onSelectDestination={setSelectedDestination}
        onStartTracking={handleStartTracking}
        onStopTracking={handleStopTracking}
        panelMode={panelMode}
        radiusMeters={radiusMeters}
        selectedDestination={selectedDestination}
        setRadiusMeters={setRadiusMeters}
        snapPoints={snapPoints}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#DCE8E5"
  },
  topBar: {
    position: "absolute",
    top: 18,
    left: 16,
    zIndex: 10
  },
  logoText: {
    color: "#1E293B",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 2.8,
    textTransform: "uppercase",
    textShadowColor: "rgba(255, 255, 255, 0.35)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6
  },
  tripHud: {
    position: "absolute",
    top: 70,
    left: 16,
    right: 16,
    borderRadius: 20,
    backgroundColor: "rgba(15, 23, 42, 0.9)",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
    zIndex: 10
  },
  tripHudTitle: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "800"
  },
  trafficRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  trafficPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  trafficPillNeutral: {
    backgroundColor: "rgba(148, 163, 184, 0.14)",
    borderColor: "rgba(148, 163, 184, 0.25)"
  },
  trafficDot: {
    width: 8,
    height: 8,
    borderRadius: 999
  },
  trafficPillText: {
    fontSize: 12,
    fontWeight: "700"
  },
  trafficDeltaText: {
    flex: 1,
    textAlign: "right",
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600"
  },
  tripHudStats: {
    flexDirection: "row",
    alignItems: "center"
  },
  tripHudStat: {
    flex: 1,
    gap: 4
  },
  tripHudLabel: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  tripHudValue: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  },
  tripHudDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: "rgba(148, 163, 184, 0.28)",
    marginHorizontal: 10
  },
  recenterFab: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    width: 54,
    height: 54
  },
  recenterFabButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    shadowColor: "#0F172A",
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8
  },
});
