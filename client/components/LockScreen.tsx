import React, { useEffect, useState } from "react";
import { StyleSheet, View, Pressable, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Fonts } from "@/constants/theme";

const COLORS = {
  background: "#F6F4EF",
  text: "#2F2F2F",
  textSecondary: "#6B6B6B",
  accent: "#AEBDAF",
};

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const insets = useSafeAreaInsets();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [biometricType, setBiometricType] = useState<string>("biometrics");

  useEffect(() => {
    checkBiometricType();
    authenticate();
  }, []);

  const checkBiometricType = async () => {
    try {
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricType("Face ID");
      } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricType("Touch ID");
      } else {
        setBiometricType("passcode");
      }
    } catch (error) {
      console.error("Error checking biometric type:", error);
    }
  };

  const authenticate = async () => {
    if (isAuthenticating) return;
    
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware) {
        setAuthError("No biometric hardware available");
        onUnlock();
        return;
      }

      if (!isEnrolled) {
        setAuthError("No biometrics enrolled on this device");
        onUnlock();
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock HearthNote",
        fallbackLabel: "Use passcode",
        cancelLabel: "Cancel",
        disableDeviceFallback: false,
      });

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onUnlock();
      } else {
        if (result.error === "user_cancel") {
          setAuthError("Authentication cancelled");
        } else {
          setAuthError("Authentication failed");
        }
      }
    } catch (error) {
      console.error("Authentication error:", error);
      setAuthError("An error occurred");
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 60 }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Feather name="lock" size={48} color={COLORS.accent} />
        </View>
        
        <ThemedText style={styles.title}>HearthNote is Locked</ThemedText>
        <ThemedText style={styles.subtitle}>
          Use {biometricType} to unlock your memories
        </ThemedText>

        {authError ? (
          <ThemedText style={styles.errorText}>{authError}</ThemedText>
        ) : null}

        <Pressable
          style={styles.unlockButton}
          onPress={authenticate}
          disabled={isAuthenticating}
        >
          <Feather 
            name="unlock" 
            size={24} 
            color="#FFFFFF" 
          />
          <ThemedText style={styles.unlockButtonText}>
            {isAuthenticating ? "Authenticating..." : `Unlock with ${biometricType}`}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(174, 189, 175, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontFamily: Fonts.serif.regular,
    color: COLORS.text,
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 32,
  },
  errorText: {
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: "#D97373",
    textAlign: "center",
    marginBottom: 16,
  },
  unlockButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.accent,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 16,
    gap: 12,
  },
  unlockButtonText: {
    fontSize: 16,
    fontFamily: Fonts.sans.medium,
    color: "#FFFFFF",
  },
});
