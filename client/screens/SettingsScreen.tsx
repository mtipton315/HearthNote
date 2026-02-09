import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  Switch,
  TextInput,
  Alert,
  Linking,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import * as Haptics from "expo-haptics";
import { Paths, File } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import Animated, { FadeIn } from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useSettings } from "@/context/SettingsContext";
import { useEntries, Entry } from "@/context/EntriesContext";
import { Spacing, BorderRadius, Fonts } from "@/constants/theme";

const HEADER_HEIGHT = 64;
const APP_VERSION = "1.0.0";

interface SettingRowProps {
  label: string;
  subtext?: string;
  rightElement?: React.ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  showDivider?: boolean;
}

function SettingRow({
  label,
  subtext,
  rightElement,
  onPress,
  destructive,
  disabled,
  showDivider = true,
}: SettingRowProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      style={[
        styles.row,
        showDivider && { borderBottomColor: theme.divider, borderBottomWidth: 1 },
      ]}
      onPress={onPress}
      disabled={!onPress || disabled}
    >
      <View style={styles.rowContent}>
        <ThemedText
          type="body"
          style={[
            styles.rowLabel,
            destructive && { color: theme.textSecondary },
            disabled && { opacity: 0.5 },
          ]}
        >
          {label}
        </ThemedText>
        {subtext ? (
          <ThemedText
            type="caption"
            style={[styles.rowSubtext, { color: theme.textSecondary }]}
          >
            {subtext}
          </ThemedText>
        ) : null}
      </View>
      {rightElement ? (
        <View style={[disabled && { opacity: 0.5 }]}>{rightElement}</View>
      ) : null}
    </Pressable>
  );
}

interface SettingSectionProps {
  title: string;
  children: React.ReactNode;
}

function SettingSection({ title, children }: SettingSectionProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.section}>
      <ThemedText
        type="caption"
        style={[styles.sectionTitle, { color: theme.textSecondary }]}
      >
        {title.toUpperCase()}
      </ThemedText>
      <View
        style={[
          styles.sectionContent,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { settings, updateSettings } = useSettings();
  const { entries, clearAllEntries } = useEntries();

  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleToggle = useCallback(
    (key: keyof typeof settings, value: boolean) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      updateSettings({ [key]: value });
    },
    [updateSettings]
  );

  const handleNameChange = useCallback(
    (name: string) => {
      updateSettings({ userName: name });
    },
    [updateSettings]
  );

  const handleSelectTime = useCallback(
    (hours: number, minutes: number) => {
      updateSettings({
        reminderTime: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
      });
      setShowTimePicker(false);
    },
    [updateSettings]
  );

  const formatDateForDisplay = (dateStr: string): string => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleExportData = async () => {
    console.log("EXPORT: pressed");

    if (Platform.OS === ("web" as string)) {
      Alert.alert("Not Available", "Export is only available on iOS and Android devices via Expo Go.");
      return;
    }

    if (entries.length === 0) {
      Alert.alert("No Data", "There are no entries to export.");
      return;
    }

    if (isExporting) return;
    setIsExporting(true);

    try {
      console.log(`EXPORT: loaded ${entries.length} entries`);

      const exportData = {
        app: "Hearth",
        exportVersion: 1,
        createdAt: new Date().toISOString(),
        entryCount: entries.length,
        entries: entries.map((entry) => ({
          id: entry.id,
          date: entry.date,
          headline: entry.headline || "",
          notes: entry.content || "",
          photos: entry.photos,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
        })),
      };

      const jsonContent = JSON.stringify(exportData, null, 2);
      const timestamp = new Date().toISOString().split("T")[0];
      const fileName = `Hearth_Export_${timestamp}.json`;

      const exportFile = new File(Paths.cache, fileName);
      await exportFile.write(jsonContent);
      const filePath = exportFile.uri;

      console.log(`EXPORT: wrote file to ${filePath}`);
      console.log("EXPORT: opening share sheet");

      if (await isAvailableAsync()) {
        await shareAsync(filePath, {
          mimeType: "application/json",
          dialogTitle: "Export your data",
          UTI: "public.json",
        });
      }

      console.log("EXPORT: success");
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error: any) {
      const errorMsg = error?.message || String(error) || "Unknown error";
      console.log(`EXPORT: error ${errorMsg}`);
      Alert.alert("Export Failed", `Error: ${errorMsg}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAllData = useCallback(() => {
    setShowDeleteModal(true);
  }, []);

  const confirmDeleteAllData = useCallback(() => {
    clearAllEntries();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowDeleteModal(false);
  }, [clearAllEntries]);

  const handleContactSupport = useCallback(() => {
    Linking.openURL("mailto:morganapps.co@gmail.com?subject=Hearth%20Support%20Request");
  }, []);

  const handlePrivacyPolicy = useCallback(() => {
    Linking.openURL("https://sites.google.com/view/hearth-privacy-policy/home");
  }, []);

  const formatTime = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText type="h4" serif style={styles.headerTitle}>
              Settings
            </ThemedText>
          </Animated.View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight + Spacing["2xl"] },
        ]}
        showsVerticalScrollIndicator={false}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
      >
        <SettingSection title="Account">
          <SettingRow
            label="Your name"
            showDivider={false}
            rightElement={
              <TextInput
                style={[styles.textInput, { color: theme.text }]}
                value={settings.userName}
                onChangeText={handleNameChange}
                placeholder="Enter your name"
                placeholderTextColor={theme.textSecondary}
              />
            }
          />
        </SettingSection>

        <SettingSection title="Privacy & Security">
          <SettingRow
            label="App Lock"
            rightElement={
              <Switch
                value={settings.appLockEnabled}
                onValueChange={(v) => handleToggle("appLockEnabled", v)}
                trackColor={{ false: theme.divider, true: theme.accent }}
              />
            }
          />
          {settings.appLockEnabled ? (
            <SettingRow
              label="Require lock on launch"
              showDivider={false}
              rightElement={
                <Switch
                  value={settings.requireLockOnLaunch}
                  onValueChange={(v) => handleToggle("requireLockOnLaunch", v)}
                  trackColor={{ false: theme.divider, true: theme.accent }}
                />
              }
            />
          ) : null}
        </SettingSection>

        <SettingSection title="Backups">
          <SettingRow
            label="Back up to iCloud"
            subtext="Keeps your days safe and available on new devices."
            rightElement={
              <Switch
                value={settings.iCloudBackupEnabled}
                onValueChange={(v) => handleToggle("iCloudBackupEnabled", v)}
                trackColor={{ false: theme.divider, true: theme.accent }}
              />
            }
          />
          <SettingRow
            label="Restore from iCloud"
            showDivider={false}
            disabled={!settings.iCloudBackupEnabled}
            onPress={
              settings.iCloudBackupEnabled
                ? () => Alert.alert("Restore", "Checking for backups...")
                : undefined
            }
            rightElement={
              <ThemedText
                type="caption"
                style={{ color: theme.accent, opacity: settings.iCloudBackupEnabled ? 1 : 0.5 }}
              >
                Restore
              </ThemedText>
            }
          />
        </SettingSection>

        <SettingSection title="Reminders">
          <SettingRow
            label="Daily reminder"
            rightElement={
              <Switch
                value={settings.dailyReminderEnabled}
                onValueChange={(v) => handleToggle("dailyReminderEnabled", v)}
                trackColor={{ false: theme.divider, true: theme.accent }}
              />
            }
          />
          {settings.dailyReminderEnabled ? (
            <SettingRow
              label="Reminder time"
              showDivider={false}
              onPress={() => setShowTimePicker(true)}
              rightElement={
                <ThemedText type="body" style={{ color: theme.accent }}>
                  {formatTime(settings.reminderTime)}
                </ThemedText>
              }
            />
          ) : null}
        </SettingSection>

        <SettingSection title="Data">
          <SettingRow
            label={isExporting ? "Preparing export..." : "Export your data"}
            onPress={handleExportData}
            disabled={isExporting}
            rightElement={
              <ThemedText type="caption" style={{ color: theme.accent }}>
                {isExporting ? "..." : "Export"}
              </ThemedText>
            }
          />
          <SettingRow
            label="Delete all data"
            showDivider={false}
            destructive
            onPress={handleDeleteAllData}
          />
        </SettingSection>

        <SettingSection title="Experience">
          <SettingRow
            label="Show calendar dots"
            subtext="Shows which days have entries."
            rightElement={
              <Switch
                value={settings.showCalendarDots}
                onValueChange={(v) => handleToggle("showCalendarDots", v)}
                trackColor={{ false: theme.divider, true: theme.accent }}
              />
            }
          />
          <SettingRow
            label="Start on"
            showDivider={false}
            rightElement={
              <View style={styles.segmentedControl}>
                <Pressable
                  style={[
                    styles.segmentButton,
                    styles.segmentButtonLeft,
                    settings.startScreen === "today" && {
                      backgroundColor: theme.accent,
                    },
                    { borderColor: theme.accent },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    updateSettings({ startScreen: "today" });
                  }}
                >
                  <ThemedText
                    type="caption"
                    style={[
                      styles.segmentText,
                      {
                        color:
                          settings.startScreen === "today"
                            ? "#fff"
                            : theme.accent,
                      },
                    ]}
                  >
                    Today
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[
                    styles.segmentButton,
                    styles.segmentButtonRight,
                    settings.startScreen === "timeline" && {
                      backgroundColor: theme.accent,
                    },
                    { borderColor: theme.accent },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    updateSettings({ startScreen: "timeline" });
                  }}
                >
                  <ThemedText
                    type="caption"
                    style={[
                      styles.segmentText,
                      {
                        color:
                          settings.startScreen === "timeline"
                            ? "#fff"
                            : theme.accent,
                      },
                    ]}
                  >
                    Timeline
                  </ThemedText>
                </Pressable>
              </View>
            }
          />
        </SettingSection>

        <SettingSection title="About">
          <SettingRow
            label="Version"
            rightElement={
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                {APP_VERSION}
              </ThemedText>
            }
          />
          <SettingRow
            label="Privacy policy"
            onPress={handlePrivacyPolicy}
            rightElement={
              <ThemedText type="caption" style={{ color: theme.accent }}>
                View
              </ThemedText>
            }
          />
          <SettingRow
            label="Contact support"
            onPress={handleContactSupport}
            rightElement={
              <ThemedText type="caption" style={{ color: theme.accent }}>
                Email
              </ThemedText>
            }
          />
          <SettingRow
            label="Copyright"
            showDivider={false}
            rightElement={
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                © Hearth
              </ThemedText>
            }
          />
        </SettingSection>

        <View style={styles.footer}>
          <ThemedText
            type="caption"
            style={[styles.footerText, { color: theme.textSecondary }]}
          >
            {entries.length} {entries.length === 1 ? "day" : "days"} kept
          </ThemedText>
        </View>
      </ScrollView>

      <Modal
        visible={showTimePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <Pressable
          style={styles.timePickerOverlay}
          onPress={() => setShowTimePicker(false)}
        >
          <View
            style={[styles.timePickerContainer, { backgroundColor: theme.card }]}
          >
            <View style={styles.timePickerHeader}>
              <ThemedText type="body" style={{ color: theme.text }}>
                Select Time
              </ThemedText>
              <Pressable onPress={() => setShowTimePicker(false)}>
                <ThemedText type="body" style={{ color: theme.accent }}>
                  Done
                </ThemedText>
              </Pressable>
            </View>
            <ScrollView style={styles.timePickerScrollView}>
              {[...Array(24)].map((_, hour) =>
                [0, 30].map((minute) => {
                  const timeStr = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
                  const isSelected = settings.reminderTime === timeStr;
                  return (
                    <Pressable
                      key={timeStr}
                      style={[
                        styles.timeOption,
                        isSelected && { backgroundColor: theme.accent + "20" },
                      ]}
                      onPress={() => handleSelectTime(hour, minute)}
                    >
                      <ThemedText
                        type="body"
                        style={[
                          styles.timeOptionText,
                          { color: isSelected ? theme.accent : theme.text },
                        ]}
                      >
                        {formatTime(timeStr)}
                      </ThemedText>
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowDeleteModal(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <ThemedText type="h4" style={[styles.modalTitle, { color: theme.text }]}>
              Delete all data
            </ThemedText>
            <ThemedText type="body" style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              This will permanently delete all stored days. This action cannot be undone.
            </ThemedText>
            <Pressable
              style={[styles.modalButton, { backgroundColor: "#D97373" }]}
              onPress={confirmDeleteAllData}
            >
              <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                Delete All Data
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.modalButtonCancel, { borderColor: theme.divider }]}
              onPress={() => setShowDeleteModal(false)}
            >
              <ThemedText type="body" style={{ color: theme.text }}>
                Cancel
              </ThemedText>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    zIndex: 10,
  },
  headerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 22,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: Fonts.sans.medium,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
    letterSpacing: 0.5,
  },
  sectionContent: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  rowContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  rowLabel: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
  },
  rowSubtext: {
    fontSize: 13,
    marginTop: Spacing.xs,
    lineHeight: 18,
  },
  textInput: {
    fontSize: 16,
    fontFamily: Fonts.sans.regular,
    textAlign: "right",
    minWidth: 120,
  },
  segmentedControl: {
    flexDirection: "row",
  },
  segmentButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
  },
  segmentButtonLeft: {
    borderTopLeftRadius: BorderRadius.sm,
    borderBottomLeftRadius: BorderRadius.sm,
    borderRightWidth: 0,
  },
  segmentButtonRight: {
    borderTopRightRadius: BorderRadius.sm,
    borderBottomRightRadius: BorderRadius.sm,
  },
  segmentText: {
    fontSize: 13,
    fontFamily: Fonts.sans.medium,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  footerText: {
    fontSize: 14,
  },
  timePickerOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  timePickerContainer: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: "50%",
  },
  timePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  timePickerScrollView: {
    maxHeight: 300,
  },
  timeOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  timeOptionText: {
    fontSize: 16,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: Spacing.xl,
  },
  modalContent: {
    width: "100%",
    maxWidth: 340,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
  },
  modalTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  modalSubtitle: {
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  modalButton: {
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  modalButtonCancel: {
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
});
