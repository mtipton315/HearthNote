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
import * as ImagePicker from "expo-image-picker";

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
  danger: "#D97373",
  star: "#E5B84C",
};

interface ExpandedDayModalProps {
  visible: boolean;
  entry: Entry | null;
  onClose: () => void;
}

const PHOTO_BORDER_RADIUS = 12;
const THUMBNAIL_SIZE = 56;
const THUMBNAIL_RADIUS = 8;
const MODAL_HORIZONTAL_MARGIN = 16;
const ADD_BUTTON_SIZE = 56;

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
  const { updateEntry, deleteEntry } = useEntries();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  const [editablePhotos, setEditablePhotos] = useState<string[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const photoListRef = useRef<FlatList>(null);

  const photoAreaWidth = screenWidth - MODAL_HORIZONTAL_MARGIN * 2 - 40;

  useEffect(() => {
    if (entry && visible) {
      setHeadline(entry.headline || "");
      setContent(entry.content || "");
      setEditablePhotos([...entry.photos]);
      setHasChanges(false);
      setIsEditing(false);
      setCurrentPhotoIndex(0);
    }
  }, [entry, visible]);

  const displayPhotos = isEditing ? editablePhotos : (entry?.photos || []);

  const handleClose = () => {
    if (isEditing && hasChanges) {
      Alert.alert(
        "Leave without saving?",
        "Your changes will be lost.",
        [
          { text: "Keep editing", style: "cancel" },
          {
            text: "Leave",
            style: "destructive",
            onPress: () => {
              setEditablePhotos([...(entry?.photos || [])]);
              setHeadline(entry?.headline || "");
              setContent(entry?.content || "");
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
    setEditablePhotos([...(entry?.photos || [])]);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!entry) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    await updateEntry(entry.id, content, editablePhotos, headline);
    
    setIsEditing(false);
    setHasChanges(false);
  };

  const handleDeletePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!entry) return;
    await deleteEntry(entry.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowDeleteModal(false);
    setIsEditing(false);
    onClose();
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
    if (!isEditing && displayPhotos.length > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setShowPhotoViewer(true);
    }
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
    if (index !== currentPhotoIndex && index >= 0 && index < displayPhotos.length) {
      setCurrentPhotoIndex(index);
    }
  };

  const handleThumbnailPress = (index: number) => {
    if (!isEditing) {
      setCurrentPhotoIndex(index);
      photoListRef.current?.scrollToIndex({ index, animated: true });
    }
  };

  const handleSetAsMain = (index: number) => {
    if (index === 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const newPhotos = [...editablePhotos];
    const [photo] = newPhotos.splice(index, 1);
    newPhotos.unshift(photo);
    setEditablePhotos(newPhotos);
    setCurrentPhotoIndex(0);
    setHasChanges(true);
    
    setTimeout(() => {
      photoListRef.current?.scrollToIndex({ index: 0, animated: true });
    }, 100);
  };

  const handleDeletePhoto = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const newPhotos = [...editablePhotos];
    newPhotos.splice(index, 1);
    setEditablePhotos(newPhotos);
    setHasChanges(true);
    
    if (currentPhotoIndex >= newPhotos.length) {
      setCurrentPhotoIndex(Math.max(0, newPhotos.length - 1));
    }
  };

  const handleAddPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        const newUris = result.assets.map(asset => asset.uri);
        setEditablePhotos([...editablePhotos, ...newUris]);
        setHasChanges(true);
      }
    } catch (error) {
      console.error("Error picking images:", error);
    }
  };

  const handleMovePhoto = (fromIndex: number, direction: "left" | "right") => {
    const toIndex = direction === "left" ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= editablePhotos.length) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const newPhotos = [...editablePhotos];
    const [photo] = newPhotos.splice(fromIndex, 1);
    newPhotos.splice(toIndex, 0, photo);
    setEditablePhotos(newPhotos);
    setHasChanges(true);
    
    if (currentPhotoIndex === fromIndex) {
      setCurrentPhotoIndex(toIndex);
    }
  };

  if (!entry) return null;

  const hasPhotos = displayPhotos.length > 0;

  const renderPhotoItem = ({ item }: { item: string }) => (
    <Pressable
      onPress={handlePhotoPress}
      style={[styles.photoSlide, { width: photoAreaWidth }]}
      disabled={isEditing}
    >
      <Image
        source={{ uri: item }}
        style={styles.mainPhoto}
        contentFit="contain"
      />
    </Pressable>
  );

  const renderThumbnail = (uri: string, index: number) => {
    const isMain = index === 0;
    
    return (
      <View key={index} style={styles.thumbnailContainer}>
        <Pressable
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
        
        {isEditing ? (
          <View style={styles.thumbnailActions}>
            {!isMain ? (
              <Pressable
                onPress={() => handleSetAsMain(index)}
                style={styles.thumbnailActionButton}
                testID={`set-main-${index}`}
              >
                <Feather name="star" size={14} color={COLORS.star} />
              </Pressable>
            ) : (
              <View style={[styles.thumbnailActionButton, styles.mainIndicator]}>
                <Feather name="star" size={14} color="#FFFFFF" />
              </View>
            )}
            <Pressable
              onPress={() => handleDeletePhoto(index)}
              style={styles.thumbnailActionButton}
              testID={`delete-photo-${index}`}
            >
              <Feather name="trash-2" size={14} color={COLORS.danger} />
            </Pressable>
          </View>
        ) : null}
        
        {isEditing && displayPhotos.length > 1 ? (
          <View style={styles.reorderButtons}>
            {index > 0 ? (
              <Pressable
                onPress={() => handleMovePhoto(index, "left")}
                style={styles.reorderButton}
              >
                <Feather name="chevron-left" size={12} color={COLORS.icon} />
              </Pressable>
            ) : <View style={styles.reorderButtonPlaceholder} />}
            {index < displayPhotos.length - 1 ? (
              <Pressable
                onPress={() => handleMovePhoto(index, "right")}
                style={styles.reorderButton}
              >
                <Feather name="chevron-right" size={12} color={COLORS.icon} />
              </Pressable>
            ) : <View style={styles.reorderButtonPlaceholder} />}
          </View>
        ) : null}
      </View>
    );
  };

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
                <View style={styles.headerActions}>
                  <Pressable
                    onPress={handleDeletePress}
                    style={styles.headerButton}
                    testID="expanded-modal-delete"
                  >
                    <Feather name="trash-2" size={20} color={COLORS.danger} />
                  </Pressable>
                  <Pressable
                    onPress={handleSave}
                    style={styles.headerButton}
                    testID="expanded-modal-save"
                  >
                    <ThemedText style={styles.saveText}>Save</ThemedText>
                  </Pressable>
                </View>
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
                      data={displayPhotos}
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
                  </View>

                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    style={styles.thumbnailScrollView}
                    contentContainerStyle={styles.thumbnailScrollContent}
                  >
                    {displayPhotos.map((uri, index) => renderThumbnail(uri, index))}
                    
                    {isEditing ? (
                      <Pressable
                        onPress={handleAddPhoto}
                        style={styles.addPhotoButton}
                        testID="add-photo-button"
                      >
                        <Feather name="plus" size={24} color={COLORS.icon} />
                      </Pressable>
                    ) : null}
                  </ScrollView>
                </View>
              ) : isEditing ? (
                <View style={styles.photoSection}>
                  <Pressable
                    onPress={handleAddPhoto}
                    style={styles.emptyPhotoPlaceholder}
                    testID="add-first-photo"
                  >
                    <Feather name="image" size={32} color={COLORS.secondaryText} />
                    <ThemedText style={styles.addPhotoText}>Add photos</ThemedText>
                  </Pressable>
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
          photos={displayPhotos}
          initialIndex={currentPhotoIndex}
          onClose={handlePhotoViewerClose}
        />
      ) : null}

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View style={styles.deleteModalOverlay}>
          <View style={styles.deleteModalContent}>
            <ThemedText style={styles.deleteModalTitle}>
              Delete this day?
            </ThemedText>
            <ThemedText style={styles.deleteModalBody}>
              This will permanently remove all content for this day.
            </ThemedText>
            <View style={styles.deleteModalButtons}>
              <Pressable
                style={[styles.deleteModalButton, styles.cancelButton]}
                onPress={() => setShowDeleteModal(false)}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={[styles.deleteModalButton, styles.confirmDeleteButton]}
                onPress={handleConfirmDelete}
              >
                <ThemedText style={styles.confirmDeleteText}>Delete</ThemedText>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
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
  thumbnailScrollView: {
    marginTop: 12,
  },
  thumbnailScrollContent: {
    gap: 8,
    flexDirection: "row",
  },
  thumbnailContainer: {
    alignItems: "center",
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
  thumbnailActions: {
    flexDirection: "row",
    marginTop: 4,
    gap: 4,
  },
  thumbnailActionButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.cardBackground,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
  },
  mainIndicator: {
    backgroundColor: COLORS.star,
    borderColor: COLORS.star,
  },
  reorderButtons: {
    flexDirection: "row",
    marginTop: 2,
    gap: 2,
  },
  reorderButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    justifyContent: "center",
    alignItems: "center",
  },
  reorderButtonPlaceholder: {
    width: 20,
    height: 20,
  },
  addPhotoButton: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: THUMBNAIL_RADIUS,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.secondaryText,
    borderStyle: "dashed",
  },
  emptyPhotoPlaceholder: {
    width: "100%",
    aspectRatio: 4 / 3,
    borderRadius: PHOTO_BORDER_RADIUS,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: COLORS.secondaryText,
    borderStyle: "dashed",
  },
  addPhotoText: {
    marginTop: 8,
    fontSize: 14,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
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
  deleteModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
  },
  deleteModalContent: {
    backgroundColor: COLORS.background,
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 320,
  },
  deleteModalTitle: {
    fontSize: 18,
    fontFamily: Fonts.serif.regular,
    color: COLORS.primaryText,
    textAlign: "center",
    marginBottom: 12,
  },
  deleteModalBody: {
    fontSize: 14,
    fontFamily: Fonts.sans.regular,
    color: COLORS.secondaryText,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  deleteModalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  deleteModalButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: COLORS.cardBackground,
  },
  confirmDeleteButton: {
    backgroundColor: COLORS.danger,
  },
  cancelButtonText: {
    fontSize: 16,
    fontFamily: Fonts.sans.medium,
    color: COLORS.primaryText,
  },
  confirmDeleteText: {
    fontSize: 16,
    fontFamily: Fonts.sans.medium,
    color: "#FFFFFF",
  },
});
