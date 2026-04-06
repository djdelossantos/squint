import Constants from "expo-constants";

import { Coordinates, RouteDetails, RouteSegment, TrafficLevel } from "@/types/domain";

type RouteResponse = {
  routes?: Array<{
    distance?: number;
    duration?: number;
    duration_typical?: number;
    legs?: Array<{
      annotation?: {
        congestion_numeric?: number[];
      };
    }>;
    geometry?: {
      type: "LineString";
      coordinates: [number, number][];
    };
  }>;
};

const MAPBOX_BASE_URL = "https://api.mapbox.com/directions/v5/mapbox/driving-traffic";

function toTrafficLevel(value?: number): TrafficLevel {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return "unknown";
  }

  if (value >= 75) {
    return "severe";
  }

  if (value >= 50) {
    return "heavy";
  }

  if (value >= 25) {
    return "moderate";
  }

  return "low";
}

function buildTrafficSegments(
  coordinates: Coordinates[],
  congestionNumeric: number[]
): RouteSegment[] {
  if (coordinates.length < 2) {
    return [];
  }

  const segments: RouteSegment[] = [];

  for (let index = 0; index < coordinates.length - 1; index += 1) {
    const traffic = toTrafficLevel(congestionNumeric[index]);
    const start = coordinates[index];
    const end = coordinates[index + 1];
    const previous = segments[segments.length - 1];

    if (previous && previous.traffic === traffic) {
      previous.coordinates.push(end);
      continue;
    }

    segments.push({
      traffic,
      coordinates: [start, end]
    });
  }

  return segments;
}

export async function getRoutePath(
  origin: Coordinates,
  destination: Coordinates
): Promise<RouteDetails | null> {
  const accessToken =
    Constants.expoConfig?.extra?.mapboxAccessToken ??
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

  if (!accessToken) {
    return null;
  }

  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const url =
    `${MAPBOX_BASE_URL}/${coordinates}` +
    `?annotations=congestion_numeric&depart_at=now&geometries=geojson&overview=full&access_token=${encodeURIComponent(accessToken)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Routing request failed with status ${response.status}`);
  }

  const data = (await response.json()) as RouteResponse;
  const route = data.routes?.[0];
  const routeCoordinates = route?.geometry?.coordinates;
  const mappedCoordinates = routeCoordinates?.map(([longitude, latitude]) => ({
    latitude,
    longitude
  }));

  if (!mappedCoordinates?.length) {
    return null;
  }

  const congestionNumeric = route?.legs?.flatMap(
    (leg) => leg.annotation?.congestion_numeric ?? []
  ) ?? [];

  return {
    coordinates: mappedCoordinates,
    distanceMeters: route?.distance ?? null,
    durationSeconds: route?.duration ?? null,
    typicalDurationSeconds: route?.duration_typical ?? null,
    segments: buildTrafficSegments(mappedCoordinates, congestionNumeric)
  };
}
