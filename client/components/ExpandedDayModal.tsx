import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { PhotoViewer } from "@/components/PhotoViewer";
import { Entry, useEntries } from "@/context/EntriesContext";
import { Fonts } from "@/constants/theme";

const COLORS = {
  background: "#F6F4EF",
  cardBackground: "#EEEAE3",
  inputBackground: "#FFFFFF",
  primaryText: "#2F2F2F",
  secondaryText: "#6B6B6B",
  icon: "#5F6B5B",
  accent: "#AEBDAF",
};

interface ExpandedDayModalProps {
  visible: boolean;
  entry: Entry | null;
  onClose: () => void;
}

const PHOTO_BORDER_RADIUS = 12;
const THUMBNAIL_SIZE = 48;
const THUMBNAIL_RADIUS = 8;
const MODAL_HORIZONTAL_MARGIN = 16;

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

export function ExpandedDayModal({
  visible,
  entry,
  onClose,
}: ExpandedDayModalProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { updateEntry } = useEntries();
  const [isEditing, setIsEditing] = useState(false);
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const photoListRef = useRef<FlatList>(null);

  const photoAreaWidth = screenWidth - MODAL_HORIZONTAL_MARGIN * 2 - 40;

  useEffect(() => {
    if (entry) {
      setHeadline(entry.headline || "");
      setContent(entry.content || "");
      setHasChanges(false);
      setIsEditing(false);
      setCurrentPhotoIndex(0);
    }
  }, [entry, visible]);

  const handleClose = () => {
    if (isEditing && hasChanges) {
      Alert.alert(
        "Leave without saving?",
        "Your changes will be lost.",
        [
          { text: "Keep editing", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              setIsEditing(false);
              setHasChanges(false);
              onClose();
            },
          },
        ]
      );
    } else {
      onClose();
    }
  };

  const handleEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!entry) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    await updateEntry(entry.id, content, entry.photos, headline);
    
    setIsEditing(false);
    setHasChanges(false);
  };

  const handleHeadlineChange = (text: string) => {
    setHeadline(text);
    setHasChanges(true);
  };

  const handleContentChange = (text: string) => {
    setContent(text);
    setHasChanges(true);
  };

  const handlePhotoPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowPhotoViewer(true);
  };

  const handlePhotoViewerClose = (finalIndex: number) => {
    setCurrentPhotoIndex(finalIndex);
    setShowPhotoViewer(false);
    setTimeout(() => {
      photoListRef.current?.scrollToIndex({ index: finalIndex, animated: false });
    }, 100);
  };

  const handlePhotoScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / photoAreaWidth);
    if (index !== currentPhotoIndex && index >= 0 && index < (entry?.photos?.length || 0)) {
      setCurrentPhotoIndex(index);
    }
  };

  const handleThumbnailPress = (index: number) => {
    setCurrentPhotoIndex(index);
    photoListRef.current?.scrollToIndex({ index, animated: true });
  };

  if (!entry) return null;

  const hasPhotos = entry.photos && entry.photos.length > 0;

  const renderPhotoItem = ({ item }: { item: string }) => (
    <Pressable
      onPress={handlePhotoPress}
      style={[styles.photoSlide, { width: photoAreaWidth }]}
    >
      <Image
        source={{ uri: item }}
        style={styles.mainPhoto}
        contentFit="contain"
      />
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
    >
      <BlurView intensity={20} tint="light" style={styles.blurContainer}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <View
            style={[
              styles.modalContent,
              {
                marginTop: insets.top + 20,
                marginBottom: insets.bottom + 20,
              },
            ]}
          >
            {/* Header */}
            <View style={styles.header}>
              <Pressable
                onPress={handleClose}
                style={styles.headerButton}
                testID="expanded-modal-close"
              >
                <Feather name="x" size={24} color={COLORS.icon} />
              </Pressable>
              
              <View style={styles.headerSpacer} />
              
              {isEditing ? (
                <Pressable
                  onPress={handleSave}
                  style={styles.headerButton}
                  testID="expanded-modal-save"
                >
                  <ThemedText style={styles.saveText}>Save</ThemedText>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleEdit}
                  style={styles.headerButton}
                  testID="expanded-modal-edit"
                >
                  <Feather name="edit-2" size={20} color={COLORS.icon} />
                </Pressable>
              )}
            </View>

            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Date */}
              <ThemedText style={styles.dateText}>
                {formatDisplayDate(entry.date)}
              </ThemedText>

              {/* Photo Area with Swipe */}
              {hasPhotos ? (
                <View style={styles.photoSection}>
                  <View style={styles.mainPhotoContainer}>
                    <FlatList
                      ref={photoListRef}
                      data={entry.photos}
                      renderItem={renderPhotoItem}
                      keyExtractor={(_, index) => index.toString()}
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
                    />
                  </View>

                  {entry.photos.length > 1 ? (
                    <View style={styles.thumbnailRow}>
                      {entry.photos.map((uri, index) => (
                        <Pressable
                          key={index}
                          onPress={() => handleThumbnailPress(index)}
                          style={[
                            styles.thumbnailWrapper,
                            currentPhotoIndex === index && styles.thumbnailSelected,
                          ]}
                        >
                          <Image
                            source={{ uri }}
                            style={styles.thumbnail}
                            contentFit="cover"
                          />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Headline */}
              <View style={styles.fieldSection}>
                <ThemedText style={styles.fieldLabel}>Headline</ThemedText>
                {isEditing ? (
                  <TextInput
                    style={styles.input}
                    value={headline}
                    onChangeText={handleHeadlineChange}
                    placeholder="One line headline"
                    placeholderTextColor={COLORS.secondaryText}
                  />
                ) : (
                  <ThemedText style={styles.headlineText}>
                    {headline || "No headline"}
                  </ThemedText>
                )}
              </View>

              {/* Content */}
              <View style={styles.fieldSection}>
                <ThemedText style={styles.fieldLabel}>Notes</ThemedText>
                {isEditing ? (
                  <TextInput
                    style={[styles.input, styles.contentInput]}
                    value={content}
                    onChangeText={handleContentChange}
                    placeholder="Your notes for this day"
                    placeholderTextColor={COLORS.secondaryText}
                    multiline
                    textAlignVertical="top"
                  />
                ) : (
                  <ThemedText style={styles.contentText}>
                    {content || "No notes"}
                  </ThemedText>
                )}
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </BlurView>

      {/* Fullscreen Photo Viewer */}
      {showPhotoViewer && hasPhotos ? (
        <PhotoViewer
          visible={true}
          photos={entry.photos}
          initialIndex={currentPhotoIndex}
          onClose={handlePhotoViewerClose}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  blurContainer: {
    flex: 1,
    backgroundColor: "rgba(246, 244, 239, 0.9)",
  },
  keyboardView: {
    flex: 1,
  },
  modalContent: {
    flex: 1,
    backgroundColor: COLORS.cardBackground,
    marginHorizontal: MODAL_HORIZONTAL_MARGIN,
    borderRadius: 22,
    overflow: "hidden",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  headerSpacer: {
    flex: 1,
  },
  saveText: {
    fontSize: 16,
    color: COLORS.accent,
    fontFamily: Fonts.sans.medium,
    fontWeight: "600",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  dateText: {
    fontSize: 18,
    color: COLORS.primaryText,
    fontFamily: Fonts.serif.regular,
    marginBottom: 20,
    textAlign: "center",
  },
  photoSection: {
    marginBottom: 24,
  },
  mainPhotoContainer: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: PHOTO_BORDER_RADIUS,
    overflow: "hidden",
    backgroundColor: COLORS.background,
  },
  photoSlide: {
    aspectRatio: 4 / 3,
    justifyContent: "center",
    alignItems: "center",
  },
  mainPhoto: {
    width: "100%",
    height: "100%",
  },
  thumbnailRow: {
    flexDirection: "row",
    marginTop: 12,
    gap: 8,
  },
  thumbnailWrapper: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: THUMBNAIL_RADIUS,
    overflow: "hidden",
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbnailSelected: {
    borderColor: COLORS.accent,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
  },
  fieldSection: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    marginBottom: 8,
  },
  headlineText: {
    fontSize: 18,
    color: COLORS.primaryText,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  contentText: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontFamily: Fonts.sans.regular,
    lineHeight: 24,
  },
  input: {
    backgroundColor: COLORS.inputBackground,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: COLORS.primaryText,
    fontFamily: Fonts.sans.regular,
  },
  contentInput: {
    minHeight: 120,
    paddingTop: 14,
  },
});
