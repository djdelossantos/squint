import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { LaunchSplash } from "@/components/LaunchSplash";
import HomeScreen from "@/screens/HomeScreen";
import { registerBackgroundTasks } from "@/services/location/backgroundTasks";

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    registerBackgroundTasks();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <HomeScreen />
      {showSplash ? <LaunchSplash onFinish={() => setShowSplash(false)} /> : null}
    </GestureHandlerRootView>
  );
}
