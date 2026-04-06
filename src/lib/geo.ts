import { Coordinates } from "@/types/domain";

export function formatRadius(radiusMeters: number) {
  return radiusMeters >= 1000
    ? `${(radiusMeters / 1000).toFixed(radiusMeters % 1000 === 0 ? 0 : 1)} km`
    : `${radiusMeters} m`;
}

export function distanceInMeters(from: Coordinates, to: Coordinates) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) *
      Math.sin(dLon / 2) *
      Math.cos(lat1) *
      Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}

export function formatDistance(distanceMeters: number) {
  if (distanceMeters >= 1000) {
    return `${(distanceMeters / 1000).toFixed(distanceMeters >= 10000 ? 0 : 1)} km`;
  }

  return `${Math.round(distanceMeters)} m`;
}

export function formatEta(durationSeconds: number) {
  const arrival = new Date(Date.now() + durationSeconds * 1000);

  return arrival.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });
}

export function formatTravelTime(durationSeconds: number) {
  const totalMinutes = Math.max(1, Math.round(durationSeconds / 60));

  if (totalMinutes >= 60) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`;
  }

  return `${totalMinutes} min`;
}

export function formatMinutesDelta(durationSeconds: number) {
  const totalMinutes = Math.max(1, Math.round(Math.abs(durationSeconds) / 60));
  return `${totalMinutes} min`;
}

export function tryParseCoordinates(input: string) {
  const [latitudeRaw, longitudeRaw] = input.split(",").map((value) => value.trim());
  const latitude = Number(latitudeRaw);
  const longitude = Number(longitudeRaw);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  return { latitude, longitude };
}
