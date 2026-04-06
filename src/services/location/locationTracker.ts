import * as Location from "expo-location";

import { Coordinates, Destination, TrackingSession } from "@/types/domain";
import { GEOFENCE_TASK_NAME } from "@/services/location/backgroundTasks";

export async function requestTrackingPermissions() {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) {
    return {
      granted: false,
      backgroundGranted: false,
      reason: "Foreground location access is required to track the trip."
    };
  }

  const background = await Location.requestBackgroundPermissionsAsync();
  if (!background.granted) {
    return {
      granted: true,
      backgroundGranted: false,
      reason:
        "Foreground tracking is available now, but background wake-up alerts need a development build with background location enabled."
    };
  }

  return {
    granted: true as const,
    backgroundGranted: true as const
  };
}

export async function getCurrentCoordinates(
  requestIfNeeded = false
): Promise<Coordinates | null> {
  const existingPermissions = await Location.getForegroundPermissionsAsync();
  const permissions = existingPermissions.granted || !requestIfNeeded
    ? existingPermissions
    : await Location.requestForegroundPermissionsAsync();

  if (!permissions.granted) {
    return null;
  }

  const lastKnown = await Location.getLastKnownPositionAsync({
    maxAge: 1000 * 60 * 5,
    requiredAccuracy: 150
  });

  if (lastKnown) {
    return {
      latitude: lastKnown.coords.latitude,
      longitude: lastKnown.coords.longitude
    };
  }

  const current = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced
  });

  return {
    latitude: current.coords.latitude,
    longitude: current.coords.longitude
  };
}

export async function watchCurrentCoordinates(
  onUpdate: (coordinates: Coordinates) => void
) {
  const permissions = await Location.getForegroundPermissionsAsync();
  if (!permissions.granted) {
    return null;
  }

  return Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 5000,
      distanceInterval: 20
    },
    (position) => {
      onUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
    }
  );
}

export async function getCountryCodeFromCoordinates(
  coordinates: Coordinates
): Promise<string | null> {
  try {
    const results = await Location.reverseGeocodeAsync(coordinates);
    const countryCode = results[0]?.isoCountryCode ?? null;
    return countryCode ? countryCode.toLowerCase() : null;
  } catch {
    return null;
  }
}

export async function startTracking(destination: Destination, radiusMeters: number) {
  const geofenceRegion: Location.LocationRegion = {
    identifier: destination.label,
    latitude: destination.coordinates.latitude,
    longitude: destination.coordinates.longitude,
    radius: radiusMeters,
    notifyOnEnter: true,
    notifyOnExit: false
  };

  await Location.startGeofencingAsync(GEOFENCE_TASK_NAME, [geofenceRegion]);

  const session: TrackingSession = {
    destination,
    radiusMeters,
    startedAt: new Date().toISOString()
  };

  return session;
}

export async function stopTracking() {
  const started = await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME);
  if (started) {
    await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
  }
}
