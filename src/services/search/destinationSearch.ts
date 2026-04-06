import Constants from "expo-constants";

import { DESTINATION_PRESETS } from "@/config/presets";
import { Coordinates, SearchResult } from "@/types/domain";
import { tryParseCoordinates } from "@/lib/geo";

type SearchDestinationsOptions = {
  countryCode?: string | null;
  currentLocation?: Coordinates | null;
};

export async function searchDestinations(
  query: string,
  options: SearchDestinationsOptions = {}
): Promise<SearchResult[]> {
  const trimmed = query.trim();

  if (!trimmed) {
    return DESTINATION_PRESETS;
  }

  const parsedCoordinates = tryParseCoordinates(trimmed);
  if (parsedCoordinates) {
    return [
      {
        id: `manual-${trimmed}`,
        label: trimmed,
        subtitle: "Pinned from typed coordinates",
        coordinates: parsedCoordinates
      }
    ];
  }

  const presetMatches = DESTINATION_PRESETS.filter((destination) => {
    const haystack = `${destination.label} ${destination.subtitle}`.toLowerCase();
    return haystack.includes(trimmed.toLowerCase());
  });

  const accessToken =
    Constants.expoConfig?.extra?.mapboxAccessToken ??
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

  if (!accessToken || trimmed.length < 2) {
    return presetMatches;
  }

  try {
    const url =
      "https://api.mapbox.com/search/geocode/v6/forward" +
      `?q=${encodeURIComponent(trimmed)}` +
      "&autocomplete=true" +
      "&limit=6" +
      "&language=en" +
      (options.countryCode ? `&country=${encodeURIComponent(options.countryCode)}` : "") +
      (options.currentLocation
        ? `&proximity=${options.currentLocation.longitude},${options.currentLocation.latitude}`
        : "") +
      `&access_token=${encodeURIComponent(accessToken)}`;

    const response = await fetch(url);
    if (!response.ok) {
      return presetMatches;
    }

    const data = (await response.json()) as {
      features?: Array<{
        id: string;
        properties?: {
          full_address?: string;
          name?: string;
          place_formatted?: string;
        };
        geometry?: {
          coordinates?: [number, number];
        };
      }>;
    };

    const remoteResults =
      data.features
        ?.map((feature) => {
          const coordinates = feature.geometry?.coordinates;
          if (!coordinates) {
            return null;
          }

          const label =
            feature.properties?.name ??
            feature.properties?.full_address ??
            trimmed;
          const subtitle =
            feature.properties?.place_formatted ??
            feature.properties?.full_address ??
            "Mapbox suggestion";

          return {
            id: `mapbox-${feature.id}`,
            label,
            subtitle,
            coordinates: {
              latitude: coordinates[1],
              longitude: coordinates[0]
            }
          };
        })
        .filter((result): result is SearchResult => Boolean(result)) ?? [];

    const dedupedRemoteResults = remoteResults.filter((remoteResult) => {
      return !presetMatches.some((preset) => preset.label === remoteResult.label);
    });

    return [...presetMatches, ...dedupedRemoteResults];
  } catch {
    return presetMatches;
  }
}
