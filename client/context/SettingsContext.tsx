import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface Settings {
  userName: string;
  appLockEnabled: boolean;
  requireLockOnLaunch: boolean;
  iCloudBackupEnabled: boolean;
  dailyReminderEnabled: boolean;
  reminderTime: string;
  showCalendarDots: boolean;
  startScreen: "today" | "timeline";
}

const defaultSettings: Settings = {
  userName: "",
  appLockEnabled: false,
  requireLockOnLaunch: false,
  iCloudBackupEnabled: false,
  dailyReminderEnabled: false,
  reminderTime: "20:00",
  showCalendarDots: true,
  startScreen: "today",
};

interface SettingsContextType {
  settings: Settings;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  isLoading: boolean;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const SETTINGS_STORAGE_KEY = "@hearth_settings";
const DAILY_REMINDER_IDENTIFIER = "hearth-daily-reminder";

async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }
  
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  return finalStatus === "granted";
}

async function scheduleDailyReminder(timeString: string): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }

  await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_IDENTIFIER);
  
  const [hours, minutes] = timeString.split(":").map(Number);
  
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_REMINDER_IDENTIFIER,
    content: {
      title: "Time to reflect",
      body: "Take a moment to capture today's memories in HearthNote.",
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: hours,
      minute: minutes,
    },
  });
}

async function cancelDailyReminder(): Promise<void> {
  if (Platform.OS === "web") {
    return;
  }
  
  await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_IDENTIFIER);
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const loadedSettings = { ...defaultSettings, ...parsed };
        setSettings(loadedSettings);
        
        if (loadedSettings.dailyReminderEnabled && Platform.OS !== "web") {
          const hasPermission = await requestNotificationPermissions();
          if (hasPermission) {
            await scheduleDailyReminder(loadedSettings.reminderTime);
          }
        }
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (newSettings: Settings) => {
    try {
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newSettings));
    } catch (error) {
      console.error("Failed to save settings:", error);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateSettings = async (updates: Partial<Settings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    await saveSettings(newSettings);
    
    if ("dailyReminderEnabled" in updates || "reminderTime" in updates) {
      if (newSettings.dailyReminderEnabled) {
        const hasPermission = await requestNotificationPermissions();
        if (hasPermission) {
          await scheduleDailyReminder(newSettings.reminderTime);
        }
      } else if ("dailyReminderEnabled" in updates && !updates.dailyReminderEnabled) {
        await cancelDailyReminder();
      }
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSettings,
        isLoading,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
