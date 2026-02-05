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
import { cacheDirectory, writeAsStringAsync, EncodingType } from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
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
  const [showExportModal, setShowExportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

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

  const exportAsJSON = async () => {
    try {
      if (entries.length === 0) {
        Alert.alert("No Data", "There are no entries to export.");
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("Not Available", "Sharing is not available on this device. Please run the app on a physical device.");
        return;
      }

      const exportData = {
        exportDate: new Date().toISOString(),
        appVersion: APP_VERSION,
        entries: entries.map((entry) => ({
          ...entry,
          photos: entry.photos.length > 0 ? `${entry.photos.length} photo(s) - photos stored locally` : [],
        })),
      };

      const jsonContent = JSON.stringify(exportData, null, 2);
      const fileName = `hearth-export-${new Date().toISOString().split("T")[0]}.json`;
      const filePath = `${cacheDirectory}${fileName}`;

      await writeAsStringAsync(filePath, jsonContent, {
        encoding: EncodingType.UTF8,
      });

      await Sharing.shareAsync(filePath, {
        UTI: "public.json",
        mimeType: "application/json",
        dialogTitle: "Save or Share Your Journal Export",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Export Failed", "There was an error exporting your data. Please try again.");
    }
  };

  const generatePDFContent = (entriesToExport: Entry[]): string => {
    const pages = entriesToExport.map((entry) => {
      const formattedDate = formatDateForDisplay(entry.date);
      const headline = entry.headline || "";
      const content = entry.content || "";
      const photoCount = entry.photos.length;

      return `
        <div style="page-break-after: always; padding: 40px; font-family: Georgia, serif; min-height: 100vh; box-sizing: border-box;">
          <div style="text-align: center; margin-bottom: 40px;">
            <h1 style="font-size: 28px; color: #2C2A27; margin: 0; font-weight: 500;">${formattedDate}</h1>
          </div>
          ${headline ? `<h2 style="font-size: 22px; color: #2C2A27; margin: 0 0 24px 0; font-weight: 500; text-align: center; font-style: italic;">"${headline}"</h2>` : ""}
          ${photoCount > 0 ? `<p style="text-align: center; color: #8E8A83; font-size: 14px; margin-bottom: 24px;">${photoCount} photo${photoCount > 1 ? "s" : ""} attached</p>` : ""}
          <div style="font-size: 16px; line-height: 1.8; color: #2C2A27; white-space: pre-wrap;">${content}</div>
        </div>
      `;
    }).join("");

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            @page { margin: 0; size: letter; }
            body { margin: 0; padding: 0; background: #F6F4EF; }
          </style>
        </head>
        <body>
          <div style="padding: 40px; text-align: center; page-break-after: always; background: #F6F4EF;">
            <h1 style="font-family: Georgia, serif; font-size: 48px; color: #2C2A27; margin-top: 100px;">Hearth</h1>
            <p style="font-family: Georgia, serif; font-size: 18px; color: #8E8A83; margin-top: 20px;">Your memories, preserved</p>
            <p style="font-family: Arial, sans-serif; font-size: 14px; color: #8E8A83; margin-top: 60px;">Exported on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
            <p style="font-family: Arial, sans-serif; font-size: 14px; color: #8E8A83;">${entriesToExport.length} ${entriesToExport.length === 1 ? "entry" : "entries"}</p>
          </div>
          ${pages}
        </body>
      </html>
    `;
  };

  const exportAsPDF = async () => {
    try {
      if (entries.length === 0) {
        Alert.alert("No Data", "There are no entries to export.");
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert("Not Available", "Sharing is not available on this device. Please run the app on a physical device.");
        return;
      }

      const sortedEntries = [...entries].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      const htmlContent = generatePDFContent(sortedEntries);

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      await Sharing.shareAsync(uri, {
        UTI: "com.adobe.pdf",
        mimeType: "application/pdf",
        dialogTitle: "Save or Share Your Journal PDF",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("PDF export error:", error);
      Alert.alert("Export Failed", "There was an error creating the PDF. Please try again.");
    }
  };

  const handleExportData = useCallback(() => {
    setShowExportModal(true);
  }, []);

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
            label="Export your data"
            onPress={handleExportData}
            rightElement={
              <ThemedText type="caption" style={{ color: theme.accent }}>
                Export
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
        visible={showExportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowExportModal(false)}
        >
          <View style={[styles.modalContent, { backgroundColor: theme.card }]}>
            <ThemedText type="h4" style={[styles.modalTitle, { color: theme.text }]}>
              Export your data
            </ThemedText>
            <ThemedText type="body" style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
              Choose an export format
            </ThemedText>
            <Pressable
              style={[styles.modalButton, { backgroundColor: theme.accent }]}
              onPress={() => {
                setShowExportModal(false);
                exportAsJSON();
              }}
            >
              <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                Export as JSON
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.modalButton, { backgroundColor: theme.accent }]}
              onPress={() => {
                setShowExportModal(false);
                exportAsPDF();
              }}
            >
              <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                Export as PDF
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.modalButtonCancel, { borderColor: theme.divider }]}
              onPress={() => setShowExportModal(false)}
            >
              <ThemedText type="body" style={{ color: theme.text }}>
                Cancel
              </ThemedText>
            </Pressable>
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
