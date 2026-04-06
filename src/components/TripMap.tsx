import { useEffect, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Circle, Marker, Polyline, Region } from "react-native-maps";

import { INITIAL_REGION } from "@/config/presets";
import { Coordinates, Destination, RouteSegment } from "@/types/domain";

type TripMapProps = {
  currentLocation: Coordinates | null;
  destination: Destination | null;
  radiusMeters: number;
  routeCoordinates: Coordinates[];
  routeSegments: RouteSegment[];
  recenterRequestId: number;
  onLongPress: (coordinates: Coordinates) => void;
};

export function TripMap({
  currentLocation,
  destination,
  radiusMeters,
  routeCoordinates,
  routeSegments,
  recenterRequestId,
  onLongPress
}: TripMapProps) {
  const mapRef = useRef<MapView>(null);

  const focusRegion: Region = useMemo(() =>
    currentLocation && destination
      ? {
          latitude:
            (currentLocation.latitude + destination.coordinates.latitude) / 2,
          longitude:
            (currentLocation.longitude + destination.coordinates.longitude) / 2,
          latitudeDelta:
            Math.max(
              Math.abs(currentLocation.latitude - destination.coordinates.latitude) *
                1.8,
              0.03
            ),
          longitudeDelta:
            Math.max(
              Math.abs(currentLocation.longitude - destination.coordinates.longitude) *
                1.8,
              0.03
            )
        }
      : destination
        ? {
            latitude: destination.coordinates.latitude,
            longitude: destination.coordinates.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05
          }
        : currentLocation
          ? {
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.015,
              longitudeDelta: 0.015
            }
          : INITIAL_REGION,
    [currentLocation, destination]
  );

  useEffect(() => {
    mapRef.current?.animateToRegion(focusRegion, 700);
  }, [focusRegion]);

  useEffect(() => {
    if (!currentLocation) {
      return;
    }

    mapRef.current?.animateToRegion(
      {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012
      },
      900
    );
  }, [currentLocation, recenterRequestId]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={focusRegion}
        onLongPress={(event) => onLongPress(event.nativeEvent.coordinate)}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {routeCoordinates.length > 1 ? (
          <>
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#6366F1"
              strokeWidth={6}
            />
            {routeSegments
              .filter((segment) => segment.traffic === "moderate")
              .map((segment, index) => (
                <Polyline
                  key={`moderate-${index}`}
                  coordinates={segment.coordinates}
                  strokeColor="#F59E0B"
                  strokeWidth={6}
                />
              ))}
            {routeSegments
              .filter((segment) => segment.traffic === "heavy" || segment.traffic === "severe")
              .map((segment, index) => (
                <Polyline
                  key={`heavy-${index}`}
                  coordinates={segment.coordinates}
                  strokeColor="#EF4444"
                  strokeWidth={6}
                />
              ))}
          </>
        ) : null}

        {destination ? (
          <>
            <Marker
              coordinate={destination.coordinates}
              title={destination.label}
              description={destination.subtitle}
            />
            {currentLocation ? (
              <Marker
                coordinate={currentLocation}
                title="Current location"
                pinColor="#2563EB"
              />
            ) : null}
            <Circle
              center={destination.coordinates}
              radius={radiusMeters}
              strokeColor="rgba(99, 102, 241, 0.9)"
              fillColor="rgba(99, 102, 241, 0.16)"
            />
          </>
        ) : null}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#DCE8E5"
  }
});
