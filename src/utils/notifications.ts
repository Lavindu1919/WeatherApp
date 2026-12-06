import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { getLastRainAlertDate, setLastRainAlertDate } from "./storage";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function scheduleRainAlert(chance: number, date?: string) {
  if (Platform.OS === "web" || chance < 60) return;

  const todayKey = date ?? new Date().toISOString().slice(0, 10);
  const lastDate = await getLastRainAlertDate();
  if (lastDate === todayKey) return;

  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Rain expected today ☔",
        body: `${chance}% chance of rain. Take an umbrella.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
      },
    });
    await setLastRainAlertDate(todayKey);
  } catch {
    // Ignore notification scheduling errors on unsupported environments
  }
}
