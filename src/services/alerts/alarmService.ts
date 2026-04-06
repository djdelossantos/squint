import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Vibration } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

let configured = false;

export async function configureAlarmNotifications() {
  if (configured) {
    return;
  }

  await Notifications.setNotificationChannelAsync("dropoff-alerts", {
    name: "Dropoff alerts",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 500, 500, 500],
    sound: "default",
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC
  });

  configured = true;
}

export async function triggerDropoffAlarm(destinationLabel: string, radiusMeters: number) {
  const runningInExpoGo = Constants.appOwnership === "expo";

  if (runningInExpoGo) {
    Vibration.vibrate([0, 400, 250, 400, 250, 600]);
    return;
  }

  await configureAlarmNotifications();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Dropoff point nearby",
      body: `You are within ${Math.round(radiusMeters)} meters of ${destinationLabel}.`,
      sound: "default",
      priority: Notifications.AndroidNotificationPriority.MAX
    },
    trigger: null
  });
}
