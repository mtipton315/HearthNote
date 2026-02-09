import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  TextInput,
  Alert,
  Dimensions,
  Modal,
  ScrollView,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";

import { ThemedText } from "@/components/ThemedText";
import { CalendarModal } from "@/components/CalendarModal";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { useSettings } from "@/context/SettingsContext";
import { Spacing, BorderRadius, Fonts, Shadows } from "@/constants/theme";

const HEADER_HEIGHT = 56;
const DATE_ROW_HEIGHT = 44;
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const PHOTO_HEIGHT = SCREEN_HEIGHT > 700 ? 260 : 220;
const THUMBNAIL_SIZE = 48;

function formatHeaderDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

function isToday(dateStr: string): boolean {
  return dateStr === getTodayDateString();
}

function navigateDate(dateStr: string, direction: number): string {
  const date = new Date(dateStr + "T12:00:00");
  date.setDate(date.getDate() + direction);
  return date.toISOString().split("T")[0];
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { getEntryByDate, addEntry, updateEntry, deleteEntry, getDatesWithEntries } = useEntries();
  const { settings } = useSettings();

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [isEditing, setIsEditing] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [pendingDate, setPendingDate] = useState<string | null>(null);

  const existingEntry = getEntryByDate(selectedDate);

  const [headline, setHeadline] = useState(existingEntry?.headline || "");
  const [content, setContent] = useState(existingEntry?.content || "");
  const [photos, setPhotos] = useState<string[]>(existingEntry?.photos || []);
  const [primaryPhotoIndex, setPrimaryPhotoIndex] = useState(0);
  const photoListRef = useRef<FlatList>(null);

  const photoAreaWidth = SCREEN_WIDTH - Spacing.lg * 2 - Spacing.lg * 2;

  useEffect(() => {
    if (existingEntry) {
      setHeadline(existingEntry.headline || "");
      setContent(existingEntry.content);
      setPhotos(existingEntry.photos || []);
    } else {
      setHeadline("");
      setContent("");
      setPhotos([]);
    }
    setPrimaryPhotoIndex(0);
    setIsEditing(false);
  }, [selectedDate, existingEntry?.id]);

  const hasUnsavedChanges = useCallback(() => {
    if (existingEntry) {
      return (
        headline !== (existingEntry.headline || "") ||
        content !== existingEntry.content ||
        JSON.stringify(photos) !== JSON.stringify(existingEntry.photos || [])
      );
    }
    return headline.trim().length > 0 || content.trim().length > 0 || photos.length > 0;
  }, [existingEntry, headline, content, photos]);

  const hasContent = headline.trim().length > 0 || content.trim().length > 0 || photos.length > 0;
  const buttonEnabled = hasUnsavedChanges() || (!existingEntry && hasContent);

  const handleAddPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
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
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);
    if (primaryPhotoIndex >= newPhotos.length) {
      setPrimaryPhotoIndex(Math.max(0, newPhotos.length - 1));
    } else if (index < primaryPhotoIndex) {
      setPrimaryPhotoIndex(primaryPhotoIndex - 1);
    }
  };

  const handleThumbnailPress = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPrimaryPhotoIndex(index);
    photoListRef.current?.scrollToIndex({ index, animated: true });
  };

  const handlePhotoScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / photoAreaWidth);
    if (index !== primaryPhotoIndex && index >= 0 && index < photos.length) {
      setPrimaryPhotoIndex(index);
    }
  };

  const renderPhotoItem = ({ item }: { item: string }) => (
    <View style={[styles.photoSlide, { width: photoAreaWidth }]}>
      <Image
        source={{ uri: item }}
        style={styles.mainPhoto}
        contentFit="contain"
        transition={200}
      />
    </View>
  );

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (hasUnsavedChanges()) {
      setShowLeaveModal(true);
    } else {
      setIsEditing(false);
    }
  };

  const handleConfirmLeave = () => {
    setHeadline(existingEntry?.headline || "");
    setContent(existingEntry?.content || "");
    setPhotos(existingEntry?.photos || []);
    setIsEditing(false);
    setShowLeaveModal(false);
    if (pendingDate) {
      setSelectedDate(pendingDate);
      setPendingDate(null);
    }
  };

  const handleSave = async () => {
    try {
      if (existingEntry) {
        await updateEntry(existingEntry.id, content.trim(), photos, headline.trim());
      } else {
        await addEntry(content.trim(), photos, selectedDate, headline.trim());
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
    } catch (error) {
      Alert.alert("Error", "Failed to save entry. Please try again.");
    }
  };

  const handleKeepThisDay = async () => {
    if (!hasContent) {
      setIsEditing(true);
      return;
    }
    await handleSave();
  };

  const handleSelectDate = (date: string) => {
    if (hasUnsavedChanges() && isEditing) {
      setPendingDate(date);
      setShowLeaveModal(true);
    } else {
      setSelectedDate(date);
    }
  };

  const handlePrevDate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = navigateDate(selectedDate, -1);
    handleSelectDate(newDate);
  };

  const handleNextDate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = navigateDate(selectedDate, 1);
    handleSelectDate(newDate);
  };

  const handleDeletePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (existingEntry) {
      await deleteEntry(existingEntry.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setShowDeleteModal(false);
    setIsEditing(false);
  };

  const datesWithEntries = getDatesWithEntries();

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      {/* Static Header */}
      <View
        style={[
          styles.headerContainer,
          {
            paddingTop: insets.top,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        {/* Title Row - matches Timeline layout */}
        <View style={styles.titleRow}>
          <View style={styles.headerSpacer} />
          <ThemedText type="h3" serif style={styles.titleText}>
            Day
          </ThemedText>
          <Pressable
            style={styles.calendarButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCalendar(true);
            }}
            testID="day-calendar-button"
          >
            <Feather name="calendar" size={22} color="#5F6B5B" />
          </Pressable>
        </View>

        {/* Date Navigation Row */}
        <View style={styles.dateRow}>
          <Pressable style={styles.chevronButton} onPress={handlePrevDate}>
            <Feather name="chevron-left" size={24} color={theme.text} />
          </Pressable>

          <Animated.View entering={FadeIn.duration(300)} style={styles.dateTextContainer}>
            <View
              style={[
                styles.datePill,
                {
                  backgroundColor: isToday(selectedDate)
                    ? theme.accent + "18"
                    : "transparent",
                },
              ]}
            >
              {isToday(selectedDate) ? (
                <View style={[styles.todayDot, { backgroundColor: theme.accent }]} />
              ) : null}
              <ThemedText type="body" style={[styles.dateText, { fontFamily: Fonts.sans.medium }]}>
                {isToday(selectedDate) ? "Today" : formatHeaderDate(selectedDate)}
              </ThemedText>
            </View>
          </Animated.View>

          <Pressable style={styles.chevronButton} onPress={handleNextDate}>
            <Feather name="chevron-right" size={24} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {/* Scrollable Content */}
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarHeight + 140 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        bottomOffset={tabBarHeight + 80}
      >
          {/* Today Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.card,
              },
              Shadows.card,
            ]}
          >
            {/* Edit/Close/Delete Buttons */}
            {isEditing ? (
              <View style={styles.cardHeaderButtons}>
                <Pressable 
                  style={styles.cardHeaderButton} 
                  onPress={handleCancelEdit}
                  testID="close-edit-button"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Feather name="x" size={22} color={theme.textSecondary} />
                </Pressable>
                {existingEntry ? (
                  <Pressable 
                    style={styles.cardHeaderButton} 
                    onPress={handleDeletePress}
                    testID="delete-entry-button"
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Feather name="trash-2" size={20} color="#D97373" />
                  </Pressable>
                ) : null}
              </View>
            ) : existingEntry ? (
              <Pressable 
                style={styles.cardHeaderButton} 
                onPress={handleEdit}
                testID="edit-button"
              >
                <ThemedText
                  type="small"
                  style={[styles.editText, { color: theme.accent }]}
                >
                  Edit
                </ThemedText>
              </Pressable>
            ) : null}

            {/* MODULE 1: Photo Area */}
            <View style={styles.photoModule}>
              <View
                style={[
                  styles.photoContainer,
                  { backgroundColor: theme.photoPlaceholder },
                ]}
              >
                {photos.length > 0 ? (
                  <FlatList
                    ref={photoListRef}
                    data={photos}
                    renderItem={renderPhotoItem}
                    keyExtractor={(item, index) => `${item}-${index}`}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handlePhotoScroll}
                    scrollEventThrottle={16}
                    getItemLayout={(_, index) => ({
                      length: photoAreaWidth,
                      offset: photoAreaWidth * index,
                      index,
                    })}
                    scrollEnabled={!isEditing}
                  />
                ) : (
                  <View style={[styles.emptyPhotoContent, { borderColor: theme.textSecondary + "40" }]}>
                    <View style={[styles.emptyPhotoIconCircle, { backgroundColor: theme.accent + "15" }]}>
                      <Feather name="camera" size={24} color={theme.accent} />
                    </View>
                    <ThemedText
                      type="small"
                      style={[styles.emptyPhotoText, { color: theme.textSecondary }]}
                    >
                      Capture a moment
                    </ThemedText>
                  </View>
                )}

                {/* Add Photo Button */}
                {(isEditing || !existingEntry) ? (
                  <Pressable
                    style={[styles.addPhotoButton, { backgroundColor: theme.backgroundRoot }]}
                    onPress={handleAddPhoto}
                  >
                    <Feather name="plus" size={18} color={theme.text} />
                  </Pressable>
                ) : null}

                {/* Remove Photo Button when editing */}
                {isEditing && photos.length > 0 ? (
                  <Pressable
                    style={[styles.removePhotoButton, { backgroundColor: theme.text }]}
                    onPress={() => handleRemovePhoto(primaryPhotoIndex)}
                  >
                    <Feather name="x" size={16} color={theme.backgroundRoot} />
                  </Pressable>
                ) : null}
              </View>

              {/* Thumbnail Strip */}
              {photos.length > 1 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.thumbnailStrip}
                >
                  {photos.map((photo, index) => (
                    <Pressable
                      key={index}
                      onPress={() => handleThumbnailPress(index)}
                      style={[
                        styles.thumbnail,
                        {
                          borderColor: index === primaryPhotoIndex ? theme.accent : "transparent",
                        },
                      ]}
                    >
                      <Image
                        source={{ uri: photo }}
                        style={styles.thumbnailImage}
                        contentFit="cover"
                      />
                    </Pressable>
                  ))}
                  {isEditing ? (
                    <Pressable
                      style={[
                        styles.addThumbnail,
                        { backgroundColor: theme.photoPlaceholder },
                      ]}
                      onPress={handleAddPhoto}
                    >
                      <Feather name="plus" size={18} color={theme.textSecondary} />
                    </Pressable>
                  ) : null}
                </ScrollView>
              ) : null}
            </View>

            {/* Divider */}
            <View style={[styles.moduleDivider, { backgroundColor: theme.cardBorder }]} />

            {/* MODULE 2: Headline Field */}
            <Animated.View entering={FadeInDown.duration(400).delay(100)} style={styles.fieldModule}>
              <ThemedText
                type="small"
                style={[styles.fieldLabel, { color: theme.textSecondary }]}
              >
                Today in a nutshell
              </ThemedText>
              {isEditing || !existingEntry ? (
                <TextInput
                  style={[
                    styles.headlineInput,
                    {
                      backgroundColor: theme.inputBackground,
                      color: theme.text,
                      fontFamily: Fonts.sans.regular,
                    },
                  ]}
                  value={headline}
                  onChangeText={setHeadline}
                  placeholder="What made today worth remembering"
                  placeholderTextColor={theme.textSecondary}
                  maxLength={100}
                />
              ) : (
                <View
                  style={[
                    styles.headlineDisplay,
                    { backgroundColor: theme.inputBackground },
                  ]}
                >
                  <ThemedText type="body" style={styles.headlineText}>
                    {headline || "What made today worth remembering"}
                  </ThemedText>
                </View>
              )}
            </Animated.View>

            {/* Divider */}
            <View style={[styles.moduleDivider, { backgroundColor: theme.cardBorder }]} />

            {/* MODULE 3: Brain Dump Field */}
            <Animated.View entering={FadeInDown.duration(400).delay(200)} style={styles.fieldModule}>
              <ThemedText
                type="small"
                style={[styles.fieldLabel, { color: theme.textSecondary }]}
              >
                Today's notes
              </ThemedText>
              <View
                style={[
                  styles.brainDumpContainer,
                  { backgroundColor: theme.inputBackground },
                ]}
              >
                {isEditing || !existingEntry ? (
                  <TextInput
                    style={[
                      styles.brainDumpInput,
                      {
                        color: theme.text,
                        fontFamily: Fonts.sans.regular,
                      },
                    ]}
                    value={content}
                    onChangeText={setContent}
                    placeholder="Talk it out or type it out"
                    placeholderTextColor={theme.textSecondary}
                    multiline
                    textAlignVertical="top"
                  />
                ) : (
                  <ThemedText
                    type="body"
                    style={[
                      styles.brainDumpText,
                      !content.trim() && { color: theme.textSecondary },
                    ]}
                  >
                    {content || "Talk it out or type it out"}
                  </ThemedText>
                )}
              </View>
            </Animated.View>
          </View>
      </KeyboardAwareScrollViewCompat>

      {/* Fixed Primary Action Button */}
      <View
        style={[
          styles.bottomAction,
          { 
            paddingBottom: tabBarHeight + 12,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            { backgroundColor: "#AEBDAF" },
            Shadows.subtle,
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            !buttonEnabled && isEditing && styles.buttonDisabled,
          ]}
          onPress={isEditing ? handleSave : handleKeepThisDay}
          disabled={!buttonEnabled && isEditing}
        >
          <ThemedText
            type="body"
            style={[styles.buttonText, { color: "#FFFFFF" }]}
          >
            {isEditing ? "Save changes" : (hasContent && !existingEntry ? "Save" : "Remember this day")}
          </ThemedText>
        </Pressable>
      </View>

      {/* Leave Without Saving Modal */}
      <Modal
        visible={showLeaveModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLeaveModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundRoot }]}>
            <ThemedText type="h4" serif style={styles.modalTitle}>
              Leave without saving?
            </ThemedText>
            <ThemedText type="body" style={[styles.modalBody, { color: theme.textSecondary }]}>
              Your updates to this day will be lost.
            </ThemedText>
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.card }]}
                onPress={() => setShowLeaveModal(false)}
              >
                <ThemedText type="body" style={{ color: theme.text }}>
                  Keep editing
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.accent }]}
                onPress={handleConfirmLeave}
              >
                <ThemedText type="body" style={{ color: theme.text }}>
                  Leave
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.backgroundRoot }]}>
            <ThemedText type="h4" serif style={styles.modalTitle}>
              Delete this day?
            </ThemedText>
            <ThemedText type="body" style={[styles.modalBody, { color: theme.textSecondary }]}>
              This will permanently remove all content for this day.
            </ThemedText>
            <View style={styles.modalButtons}>
              <Pressable
                style={[styles.modalButton, { backgroundColor: theme.card }]}
                onPress={() => setShowDeleteModal(false)}
              >
                <ThemedText type="body" style={{ color: theme.text }}>
                  Cancel
                </ThemedText>
              </Pressable>
              <Pressable
                style={[styles.modalButton, { backgroundColor: "#D97373" }]}
                onPress={handleConfirmDelete}
              >
                <ThemedText type="body" style={{ color: "#FFFFFF" }}>
                  Delete
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Calendar Modal */}
      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        onSelectDate={handleSelectDate}
        datesWithEntries={datesWithEntries}
        selectedDate={selectedDate}
        showDots={settings.showCalendarDots}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    zIndex: 10,
  },
  titleRow: {
    height: HEADER_HEIGHT,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  headerSpacer: {
    width: 44,
  },
  titleText: {
    fontSize: 26,
    textAlign: "center",
  },
  dateRow: {
    height: DATE_ROW_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  chevronButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  dateTextContainer: {
    flex: 1,
    alignItems: "center",
  },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  todayDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dateText: {
    fontSize: 16,
  },
  calendarButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: 12,
  },
  card: {
    borderRadius: 22,
    padding: Spacing.lg,
    position: "relative",
  },
  cardHeaderButtons: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    zIndex: 100,
    flexDirection: "row",
    gap: 4,
  },
  cardHeaderButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  editText: {
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  photoModule: {
    marginTop: 44,
  },
  photoContainer: {
    height: PHOTO_HEIGHT,
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  mainPhoto: {
    width: "100%",
    height: "100%",
  },
  photoSlide: {
    height: PHOTO_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyPhotoContent: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 14,
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    bottom: 16,
  },
  emptyPhotoIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  emptyPhotoText: {
    marginTop: 2,
    fontSize: 14,
  },
  addPhotoButton: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  removePhotoButton: {
    position: "absolute",
    top: Spacing.sm,
    left: Spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailStrip: {
    flexDirection: "row",
    marginTop: 10,
    gap: 8,
  },
  thumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: 10,
    borderWidth: 2,
    overflow: "hidden",
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
  },
  addThumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  moduleDivider: {
    height: 1,
    marginTop: 16,
    marginHorizontal: 4,
    opacity: 0.5,
  },
  fieldModule: {
    marginTop: 14,
  },
  fieldLabel: {
    fontSize: 13,
    marginBottom: Spacing.xs,
  },
  headlineInput: {
    height: 44,
    borderRadius: 14,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  headlineDisplay: {
    height: 44,
    borderRadius: 14,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  headlineText: {
    fontSize: 16,
  },
  brainDumpContainer: {
    minHeight: 160,
    maxHeight: 320,
    borderRadius: 16,
    padding: 12,
    position: "relative",
  },
  brainDumpInput: {
    fontSize: 16,
    lineHeight: 24,
    minHeight: 136,
    paddingBottom: 40,
  },
  brainDumpText: {
    fontSize: 16,
    lineHeight: 24,
    paddingBottom: 40,
  },
  micButton: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomAction: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.lg,
  },
  modalContent: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 22,
    padding: Spacing["2xl"],
  },
  modalTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  modalBody: {
    textAlign: "center",
    marginBottom: Spacing["2xl"],
  },
  modalButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  modalButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
