import { Destination } from "@/types/domain";

export const DEFAULT_RADIUS_METERS = 800;

export const RADIUS_OPTIONS_METERS = [250, 500, 800, 1000, 1500, 2000];

export const DESTINATION_PRESETS: Destination[] = [
  {
    id: "cubao",
    label: "Araneta City Cubao",
    subtitle: "Bus and rail interchange",
    coordinates: { latitude: 14.6194, longitude: 121.0537 }
  },
  {
    id: "ayala",
    label: "Ayala One Terminal",
    subtitle: "Makati transport hub",
    coordinates: { latitude: 14.5514, longitude: 121.0244 }
  },
  {
    id: "taft",
    label: "Taft Avenue Station",
    subtitle: "EDSA-Taft transfer point",
    coordinates: { latitude: 14.5377, longitude: 120.9984 }
  }
];

export const INITIAL_REGION = {
  latitude: 14.5995,
  longitude: 120.9842,
  latitudeDelta: 0.18,
  longitudeDelta: 0.18
};
