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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [pickerHour, setPickerHour] = useState("");
  const [pickerMinute, setPickerMinute] = useState("");
  const [pickerPeriod, setPickerPeriod] = useState<"AM" | "PM">("AM");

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

  const openTimePicker = useCallback(() => {
    const [h, m] = settings.reminderTime.split(":").map(Number);
    const hour12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    setPickerHour(hour12.toString());
    setPickerMinute(m.toString().padStart(2, "0"));
    setPickerPeriod(h >= 12 ? "PM" : "AM");
    setShowTimePicker(true);
  }, [settings.reminderTime]);

  const handleSaveTime = useCallback(() => {
    let h = parseInt(pickerHour, 10);
    const m = parseInt(pickerMinute, 10);
    if (isNaN(h) || isNaN(m) || h < 1 || h > 12 || m < 0 || m > 59) return;
    if (pickerPeriod === "AM" && h === 12) h = 0;
    else if (pickerPeriod === "PM" && h !== 12) h += 12;
    updateSettings({
      reminderTime: `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowTimePicker(false);
  }, [pickerHour, pickerMinute, pickerPeriod, updateSettings]);

  const formatDateForDisplay = (dateStr: string): string => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleExportPress = () => {
    if (Platform.OS === ("web" as string)) {
      Alert.alert("Not Available", "Export is only available on iOS and Android devices via Expo Go.");
      return;
    }
    if (entries.length === 0) {
      Alert.alert("No Data", "There are no entries to export.");
      return;
    }
    setShowExportModal(true);
  };

  const runExportJSON = async () => {
    setIsExporting(true);
    try {
      const exportData = {
        app: "HearthNote",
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
      const fileName = `HearthNote_Export_${timestamp}.json`;
      const exportFile = new File(Paths.cache, fileName);
      await exportFile.write(jsonContent);

      if (await isAvailableAsync()) {
        await shareAsync(exportFile.uri, {
          mimeType: "application/json",
          dialogTitle: "Export your data",
          UTI: "public.json",
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert("Export Failed", `Error: ${error?.message || String(error)}`);
    } finally {
      setIsExporting(false);
    }
  };

  const escapeHtml = (text: string): string => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  const buildPdfHtml = (entriesToExport: Entry[], photoBase64Map: Record<string, string>): string => {
    const sorted = [...entriesToExport].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const exportDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const entryBlocks = sorted
      .map((entry) => {
        const dateObj = new Date(entry.date + "T00:00:00");
        const dateFormatted = dateObj.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });
        const headline = entry.headline?.trim()
          ? `<div class="headline">${escapeHtml(entry.headline)}</div>`
          : "";
        const notes = entry.content?.trim()
          ? `<div class="body-text">${escapeHtml(entry.content)}</div>`
          : "";

        const mainPhotoUri = entry.photos.length > 0 ? entry.photos[0] : null;
        const mainPhotoBase64 = mainPhotoUri ? photoBase64Map[mainPhotoUri] : null;
        const extraCount = entry.photos.length > 1 ? entry.photos.length - 1 : 0;

        let photoContent: string;
        if (mainPhotoBase64) {
          photoContent = `<div class="photo-area">
            <img src="data:image/jpeg;base64,${mainPhotoBase64}" class="photo-img" />
            ${extraCount > 0 ? `<div class="photo-count">+${extraCount} more</div>` : ""}
          </div>`;
        } else {
          photoContent = `<div class="photo-area"><div class="photo-empty"></div></div>`;
        }

        return `
          <div class="card">
            <div class="card-left">
              ${photoContent}
            </div>
            <div class="card-right">
              <div class="date-text">${dateFormatted}</div>
              ${headline}
              ${notes}
            </div>
          </div>
        `;
      })
      .join("");

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { margin: 36px 28px; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, 'Helvetica Neue', sans-serif;
    background: #F6F4EF;
    color: #2C2A27;
  }
  .header {
    text-align: center;
    padding: 12px 0 28px 0;
  }
  .header-title {
    font-size: 28px;
    font-weight: 700;
    color: #2C2A27;
    letter-spacing: 0.5px;
  }
  .header-sub {
    font-size: 12px;
    color: #8E8A83;
    margin-top: 5px;
  }
  .card {
    background: #EEEAE3;
    border-radius: 16px;
    padding: 14px;
    margin-bottom: 16px;
    display: flex;
    flex-direction: row;
    page-break-inside: avoid;
  }
  .card-left {
    width: 38%;
    flex-shrink: 0;
  }
  .photo-area {
    background: #F6F4EF;
    border-radius: 12px;
    width: 100%;
    aspect-ratio: 4/3;
    overflow: hidden;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .photo-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .photo-count {
    position: absolute;
    bottom: 6px;
    right: 6px;
    background: rgba(0,0,0,0.5);
    color: #fff;
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 8px;
  }
  .photo-empty {
    width: 100%;
    height: 100%;
  }
  .card-right {
    flex: 1;
    padding-left: 14px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }
  .date-text {
    font-size: 13px;
    color: #6B6B6B;
    margin-bottom: 6px;
  }
  .headline {
    font-size: 17px;
    font-weight: 500;
    color: #2F2F2F;
    margin-bottom: 6px;
    line-height: 1.3;
  }
  .body-text {
    font-size: 14px;
    color: #6B6B6B;
    line-height: 1.45;
    white-space: pre-wrap;
  }
  .footer {
    text-align: center;
    padding: 20px 0;
    font-size: 11px;
    color: #8E8A83;
  }
</style>
</head>
<body>
  <div class="header">
    <div class="header-title">HearthNote</div>
    <div class="header-sub">${exportDate} &middot; ${sorted.length} ${sorted.length === 1 ? "entry" : "entries"}</div>
  </div>
  ${entryBlocks}
  <div class="footer">Exported from HearthNote</div>
</body>
</html>`;
  };

  const readPhotoAsBase64 = async (uri: string): Promise<string | null> => {
    try {
      const file = new File(uri);
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      return btoa(binary);
    } catch {
      return null;
    }
  };

  const runExportPDF = async () => {
    setIsExporting(true);
    try {
      const photoBase64Map: Record<string, string> = {};
      const photoUris = entries
        .filter((e) => e.photos.length > 0)
        .map((e) => e.photos[0]);
      const uniqueUris = [...new Set(photoUris)];

      await Promise.all(
        uniqueUris.map(async (uri) => {
          const b64 = await readPhotoAsBase64(uri);
          if (b64) {
            photoBase64Map[uri] = b64;
          }
        })
      );

      const html = buildPdfHtml(entries, photoBase64Map);
      const { uri } = await Print.printToFileAsync({ html });

      if (await isAvailableAsync()) {
        await shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Export your journal",
          UTI: "com.adobe.pdf",
        });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert("Export Failed", `Error: ${error?.message || String(error)}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJSON = () => {
    setShowExportModal(false);
    setTimeout(() => runExportJSON(), 500);
  };

  const handleExportPDF = () => {
    setShowExportModal(false);
    setTimeout(() => runExportPDF(), 500);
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
    Linking.openURL("mailto:morganapps.co@gmail.com?subject=HearthNote%20Support%20Request");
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
              onPress={openTimePicker}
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
            onPress={handleExportPress}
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
                © {new Date().getFullYear()} HearthNote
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
        animationType="fade"
        onRequestClose={() => setShowTimePicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowTimePicker(false)}
        >
          <Pressable
            style={[styles.modalContent, { backgroundColor: theme.card }]}
            onPress={() => {}}
          >
            <ThemedText type="h4" style={[styles.modalTitle, { color: theme.text }]}>
              Set reminder time
            </ThemedText>

            <View style={styles.timeInputRow}>
              <View style={styles.timeFieldGroup}>
                <ThemedText type="caption" style={[styles.timeFieldLabel, { color: theme.textSecondary }]}>
                  Hour
                </ThemedText>
                <TextInput
                  style={[styles.timeInput, { color: theme.text, backgroundColor: theme.backgroundRoot, borderColor: theme.cardBorder }]}
                  value={pickerHour}
                  onChangeText={(t) => {
                    const cleaned = t.replace(/[^0-9]/g, "").substring(0, 2);
                    setPickerHour(cleaned);
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="12"
                  placeholderTextColor={theme.textSecondary}
                  testID="input-reminder-hour"
                />
              </View>

              <ThemedText type="h3" style={[styles.timeColon, { color: theme.text }]}>
                :
              </ThemedText>

              <View style={styles.timeFieldGroup}>
                <ThemedText type="caption" style={[styles.timeFieldLabel, { color: theme.textSecondary }]}>
                  Min
                </ThemedText>
                <TextInput
                  style={[styles.timeInput, { color: theme.text, backgroundColor: theme.backgroundRoot, borderColor: theme.cardBorder }]}
                  value={pickerMinute}
                  onChangeText={(t) => {
                    const cleaned = t.replace(/[^0-9]/g, "").substring(0, 2);
                    setPickerMinute(cleaned);
                  }}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="00"
                  placeholderTextColor={theme.textSecondary}
                  testID="input-reminder-minute"
                />
              </View>

              <View style={styles.periodToggle}>
                <Pressable
                  style={[
                    styles.periodButton,
                    styles.periodButtonTop,
                    { borderColor: theme.accent },
                    pickerPeriod === "AM" && { backgroundColor: theme.accent },
                  ]}
                  onPress={() => setPickerPeriod("AM")}
                  testID="button-period-am"
                >
                  <ThemedText
                    type="caption"
                    style={{
                      color: pickerPeriod === "AM" ? "#FFFFFF" : theme.accent,
                      fontFamily: Fonts.sans.medium,
                    }}
                  >
                    AM
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={[
                    styles.periodButton,
                    styles.periodButtonBottom,
                    { borderColor: theme.accent },
                    pickerPeriod === "PM" && { backgroundColor: theme.accent },
                  ]}
                  onPress={() => setPickerPeriod("PM")}
                  testID="button-period-pm"
                >
                  <ThemedText
                    type="caption"
                    style={{
                      color: pickerPeriod === "PM" ? "#FFFFFF" : theme.accent,
                      fontFamily: Fonts.sans.medium,
                    }}
                  >
                    PM
                  </ThemedText>
                </Pressable>
              </View>
            </View>

            <Pressable
              style={[styles.modalButton, { backgroundColor: theme.accent }]}
              onPress={handleSaveTime}
              testID="button-save-time"
            >
              <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                Save
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.modalButtonCancel, { borderColor: theme.divider }]}
              onPress={() => setShowTimePicker(false)}
              testID="button-cancel-time"
            >
              <ThemedText type="body" style={{ color: theme.text }}>
                Cancel
              </ThemedText>
            </Pressable>
          </Pressable>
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
              Choose a format for your export.
            </ThemedText>
            <Pressable
              style={[styles.modalButton, { backgroundColor: theme.accent }]}
              onPress={handleExportPDF}
            >
              <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                PDF Journal
              </ThemedText>
            </Pressable>
            <Pressable
              style={[styles.modalButtonCancel, { borderColor: theme.divider }]}
              onPress={handleExportJSON}
            >
              <ThemedText type="body" style={{ color: theme.text }}>
                JSON Data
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
  timeInputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
    marginTop: Spacing.md,
  },
  timeFieldGroup: {
    alignItems: "center",
  },
  timeFieldLabel: {
    fontSize: 11,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  timeInput: {
    width: 64,
    height: 56,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 28,
    fontFamily: Fonts.sans.medium,
    textAlign: "center",
  },
  timeColon: {
    fontSize: 28,
    marginBottom: 4,
    marginHorizontal: 2,
  },
  periodToggle: {
    marginLeft: Spacing.sm,
    marginBottom: 0,
  },
  periodButton: {
    width: 48,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  periodButtonTop: {
    borderTopLeftRadius: BorderRadius.sm,
    borderTopRightRadius: BorderRadius.sm,
    borderBottomWidth: 0,
  },
  periodButtonBottom: {
    borderBottomLeftRadius: BorderRadius.sm,
    borderBottomRightRadius: BorderRadius.sm,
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
