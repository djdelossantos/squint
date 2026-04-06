import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

import { triggerDropoffAlarm } from "@/services/alerts/alarmService";

export const GEOFENCE_TASK_NAME = "squint-geofence-task";

let tasksRegistered = false;

export function registerBackgroundTasks() {
  if (tasksRegistered) {
    return;
  }

  TaskManager.defineTask(GEOFENCE_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.warn("Squint geofence task failed", error.message);
      return;
    }

    const event = data as
      | {
          eventType: Location.GeofencingEventType;
          region: Location.LocationRegion & {
            identifier?: string;
            notifyOnEnter?: boolean;
          };
        }
      | undefined;

    if (!event || event.eventType !== Location.GeofencingEventType.Enter) {
      return;
    }

    await triggerDropoffAlarm(
      event.region.identifier ?? "your destination",
      event.region.radius
    );
  });

  tasksRegistered = true;
}
