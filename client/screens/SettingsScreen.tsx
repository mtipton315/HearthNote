import React, { useState } from "react";
import { StyleSheet, View, Image, Switch, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { SettingsSection } from "@/components/SettingsSection";
import { SettingsRow } from "@/components/SettingsRow";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { entries } = useEntries();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const handleToggleNotifications = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNotificationsEnabled(value);
  };

  const handleAbout = () => {
    Alert.alert(
      "Hearth",
      "Version 1.0.0\n\nA private, offline-first memory and journaling app.\n\nYour data stays on your device.",
      [{ text: "OK" }]
    );
  };

  const handlePrivacy = () => {
    Alert.alert(
      "Privacy",
      "Hearth is designed with your privacy in mind.\n\n• All data is stored locally on your device\n• No data is sent to external servers\n• No analytics or tracking\n• You own all of your data",
      [{ text: "OK" }]
    );
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: Spacing["2xl"],
          paddingBottom: tabBarHeight + Spacing.xl,
        },
      ]}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View
        entering={FadeInDown.duration(400)}
        style={styles.profileSection}
      >
        <View
          style={[
            styles.avatarContainer,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <Image
            source={require("../../assets/images/default-avatar.png")}
            style={styles.avatar}
            resizeMode="cover"
          />
        </View>
        <ThemedText type="h3" serif style={styles.greeting}>
          Your Journal
        </ThemedText>
        <ThemedText
          type="body"
          style={[styles.entriesCount, { color: theme.textSecondary }]}
        >
          {entries.length} {entries.length === 1 ? "entry" : "entries"} recorded
        </ThemedText>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(400)}>
        <SettingsSection title="Preferences">
          <SettingsRow
            label="Daily Reminder"
            icon="bell"
            showChevron={false}
            rightElement={
              <Switch
                value={notificationsEnabled}
                onValueChange={handleToggleNotifications}
                trackColor={{
                  false: theme.backgroundSecondary,
                  true: theme.accent,
                }}
                thumbColor={theme.buttonText}
              />
            }
          />
        </SettingsSection>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200).duration(400)}>
        <SettingsSection title="About">
          <SettingsRow
            label="About Hearth"
            icon="info"
            onPress={handleAbout}
          />
          <View
            style={[styles.divider, { backgroundColor: theme.cardBorder }]}
          />
          <SettingsRow
            label="Privacy"
            icon="shield"
            onPress={handlePrivacy}
          />
        </SettingsSection>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(300).duration(400)}
        style={styles.footer}
      >
        <ThemedText
          type="small"
          style={[styles.footerText, { color: theme.textSecondary }]}
        >
          Made with care for your memories
        </ThemedText>
      </Animated.View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  profileSection: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    overflow: "hidden",
    marginBottom: Spacing.lg,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  greeting: {
    marginBottom: Spacing.xs,
  },
  entriesCount: {
    textAlign: "center",
  },
  divider: {
    height: 1,
    marginLeft: Spacing.lg + 32 + Spacing.md,
  },
  footer: {
    alignItems: "center",
    marginTop: Spacing["2xl"],
  },
  footerText: {
    textAlign: "center",
  },
});
