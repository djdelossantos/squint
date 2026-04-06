# Squint

Squint is a commuter-focused mobile app that watches a rider's destination in the background and alerts them before they miss their stop.

## Baseline feature set

- Pick a destination by tapping the map or searching seeded dropoff points.
- Choose an alert radius in meters or kilometers.
- Start a background geofence that wakes the user when they enter that radius.
- Deliver a high-priority local notification with sound as the baseline alarm.

## Architecture

The app is split into small modules so we can keep adding capabilities like LEGO blocks:

- `src/screens`: product flows and orchestration
- `src/components`: reusable interface blocks
- `src/services/search`: destination lookup providers
- `src/services/location`: permission handling, geofencing, and background task registration
- `src/services/alerts`: notification and alarm delivery
- `src/lib`: shared utility logic like distance calculations
- `src/types`: domain models for destinations and active trips

## Why geofencing first

For the baseline commuter wake-up feature, geofencing is a better first primitive than always-on polling:

- lower battery impact
- fits the user's mental model of "alert me within X distance"
- works well with one active destination per trip
- gives us a clean foundation for future layers like route progress, ETA prediction, commute mode detection, and saved stops

## Future LEGO blocks

- Add real place search with Google Places or Mapbox Geocoding.
- Save favorite stops and recent destinations.
- Support route-aware alerts for buses and trains.
- Add escalating alarms, vibration patterns, and wearable notifications.
- Add commute sessions with auto-expiry and trip history.
- Add shared stops and family safety notifications.

## Running locally

1. Install dependencies with `npm install`.
2. Start the app with `npm run start`.
3. Run on device or simulator using Expo.

## Important platform note

This baseline uses Expo geofencing plus local notifications. Real production wake-up reliability, especially on iOS when the phone is locked or battery optimizations are aggressive, should be validated on physical devices. If we want stronger guarantees later, we may want to move parts of alarm playback and background execution to native modules.
