export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type Destination = {
  id: string;
  label: string;
  subtitle: string;
  coordinates: Coordinates;
};

export type TrackingSession = {
  destination: Destination;
  radiusMeters: number;
  startedAt: string;
};

export type SearchResult = Destination;

export type RouteDetails = {
  coordinates: Coordinates[];
  distanceMeters: number | null;
  durationSeconds: number | null;
  typicalDurationSeconds: number | null;
  segments: RouteSegment[];
};

export type TrafficLevel =
  | "low"
  | "moderate"
  | "heavy"
  | "severe"
  | "unknown";

export type RouteSegment = {
  coordinates: Coordinates[];
  traffic: TrafficLevel;
};
