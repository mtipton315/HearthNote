import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  Fraunces_400Regular,
  Fraunces_500Medium,
} from "@expo-google-fonts/fraunces";
import {
  Inter_400Regular,
  Inter_500Medium,
} from "@expo-google-fonts/inter";

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";

import RootStackNavigator from "@/navigation/RootStackNavigator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LockScreen } from "@/components/LockScreen";
import { EntriesProvider } from "@/context/EntriesContext";
import { SettingsProvider, useSettings } from "@/context/SettingsContext";

SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { settings, isLoading } = useSettings();
  const [isLocked, setIsLocked] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (settings.appLockEnabled && settings.requireLockOnLaunch) {
        setIsLocked(true);
      } else {
        setIsLocked(false);
      }
    }
  }, [isLoading, settings.appLockEnabled, settings.requireLockOnLaunch]);

  const handleUnlock = () => {
    setIsLocked(false);
  };

  if (isLoading) {
    return null;
  }

  if (isLocked && settings.appLockEnabled && settings.requireLockOnLaunch) {
    return (
      <SafeAreaProvider>
        <LockScreen onUnlock={handleUnlock} />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.root}>
        <KeyboardProvider>
          <NavigationContainer>
            <RootStackNavigator />
          </NavigationContainer>
          <StatusBar style="dark" />
        </KeyboardProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_400Regular,
    Fraunces_500Medium,
    Inter_400Regular,
    Inter_500Medium,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SettingsProvider>
          <EntriesProvider>
            <AppContent />
          </EntriesProvider>
        </SettingsProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
