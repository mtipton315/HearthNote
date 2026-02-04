import React, { useState, useCallback, useEffect, useLayoutEffect } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  TextInput,
  Alert,
  ScrollView,
  Platform,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";
import { PhotoArea } from "@/components/PhotoArea";
import { CalendarModal } from "@/components/CalendarModal";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing, BorderRadius, Fonts } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const HEADER_HEIGHT = 64;

function formatHeaderDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { getEntryByDate, addEntry, updateEntry, getDatesWithEntries } = useEntries();

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [isEditing, setIsEditing] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  const existingEntry = getEntryByDate(selectedDate);

  const [content, setContent] = useState(existingEntry?.content || "");
  const [photos, setPhotos] = useState<string[]>(existingEntry?.photos || []);

  useEffect(() => {
    if (existingEntry) {
      setContent(existingEntry.content);
      setPhotos(existingEntry.photos || []);
    } else {
      setContent("");
      setPhotos([]);
    }
    setIsEditing(false);
  }, [selectedDate, existingEntry?.id]);

  const hasUnsavedChanges = () => {
    if (existingEntry) {
      return (
        content !== existingEntry.content ||
        JSON.stringify(photos) !== JSON.stringify(existingEntry.photos || [])
      );
    }
    return content.trim().length > 0 || photos.length > 0;
  };

  const handleAddPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newPhotos = result.assets.map((asset) => asset.uri);
      setPhotos([...photos, ...newPhotos]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleRemovePhoto = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (hasUnsavedChanges()) {
      Alert.alert("Discard changes?", "", [
        { text: "Go back", style: "cancel" },
        {
          text: "Leave without saving",
          style: "destructive",
          onPress: () => {
            setContent(existingEntry?.content || "");
            setPhotos(existingEntry?.photos || []);
            setIsEditing(false);
          },
        },
      ]);
    } else {
      setIsEditing(false);
    }
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    
    try {
      if (existingEntry) {
        await updateEntry(existingEntry.id, content.trim(), photos);
      } else {
        await addEntry(content.trim(), photos, selectedDate);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
    } catch (error) {
      Alert.alert("Error", "Failed to save entry. Please try again.");
    }
  };

  const handleKeepThisDay = async () => {
    if (!content.trim() && photos.length === 0) {
      setIsEditing(true);
      return;
    }

    await handleSave();
  };

  const handleSelectDate = (date: string) => {
    if (hasUnsavedChanges() && isEditing) {
      Alert.alert("Discard changes?", "", [
        { text: "Go back", style: "cancel" },
        {
          text: "Leave without saving",
          style: "destructive",
          onPress: () => {
            setSelectedDate(date);
          },
        },
      ]);
    } else {
      setSelectedDate(date);
    }
  };

  const datesWithEntries = getDatesWithEntries();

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
          <View style={styles.headerSpacer} />
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText type="h4" serif style={styles.headerDate}>
              {formatHeaderDate(selectedDate)}
            </ThemedText>
          </Animated.View>
          <Pressable
            style={styles.calendarButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCalendar(true);
            }}
          >
            <Feather name="calendar" size={24} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarHeight + Spacing["5xl"] + 52 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
      >
        <Animated.View
          entering={FadeInDown.delay(100).duration(400)}
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          {isEditing ? (
            <Pressable style={styles.closeButton} onPress={handleCancelEdit}>
              <Feather name="x" size={24} color={theme.textSecondary} />
            </Pressable>
          ) : existingEntry ? (
            <Pressable style={styles.editButton} onPress={handleEdit}>
              <ThemedText
                type="small"
                style={[styles.editText, { color: theme.accent }]}
              >
                Edit
              </ThemedText>
            </Pressable>
          ) : null}

          <PhotoArea
            photos={photos}
            isEditing={isEditing}
            onAddPhoto={handleAddPhoto}
            onRemovePhoto={handleRemovePhoto}
          />

          <View style={styles.textContainer}>
            {isEditing ? (
              <TextInput
                style={[
                  styles.textInput,
                  {
                    color: theme.text,
                    fontFamily: Fonts.sans.regular,
                  },
                ]}
                value={content}
                onChangeText={setContent}
                placeholder="What made today worth keeping?"
                placeholderTextColor={theme.textSecondary}
                multiline
                autoFocus={!existingEntry}
                textAlignVertical="top"
              />
            ) : (
              <Pressable onPress={handleEdit}>
                {content.trim() ? (
                  <ThemedText type="body" style={styles.contentText}>
                    {content}
                  </ThemedText>
                ) : (
                  <ThemedText
                    type="body"
                    style={[
                      styles.placeholderText,
                      { color: theme.textSecondary },
                    ]}
                  >
                    What made today worth keeping?
                  </ThemedText>
                )}
              </Pressable>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      <View
        style={[
          styles.bottomAction,
          {
            paddingBottom: tabBarHeight + Spacing.lg,
          },
        ]}
      >
        <Pressable
          style={[
            styles.primaryButton,
            { backgroundColor: theme.accent },
          ]}
          onPress={isEditing ? handleSave : handleKeepThisDay}
        >
          <ThemedText
            type="body"
            style={[styles.buttonText, { color: theme.buttonText }]}
          >
            {isEditing ? "Save changes" : "Keep this day"}
          </ThemedText>
        </Pressable>
      </View>

      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        onSelectDate={handleSelectDate}
        datesWithEntries={datesWithEntries}
        selectedDate={selectedDate}
      />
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
  },
  headerSpacer: {
    width: 40,
  },
  headerDate: {
    textAlign: "center",
    fontSize: 22,
  },
  calendarButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  card: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  editButton: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    zIndex: 20,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  editText: {
    fontWeight: "500",
  },
  closeButton: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    zIndex: 20,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  textContainer: {
    padding: Spacing.lg,
  },
  textInput: {
    fontSize: 16,
    lineHeight: 23.2,
    minHeight: 120,
  },
  contentText: {
    lineHeight: 23.2,
  },
  placeholderText: {
    lineHeight: 23.2,
  },
  bottomAction: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
  },
  primaryButton: {
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
});
