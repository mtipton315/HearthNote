import React, { useState, useRef } from "react";
import {
  StyleSheet,
  Pressable,
  View,
  useWindowDimensions,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Alert,
} from "react-native";
import { Image } from "expo-image";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
  runOnJS,
} from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Fonts } from "@/constants/theme";
import { Entry } from "@/context/EntriesContext";

interface TimelineCardProps {
  entry: Entry;
  onPress?: () => void;
  onDelete?: () => void;
}

const COLORS = {
  cardBackground: "#EEEAE3",
  screenBackground: "#F6F4EF",
  primaryText: "#2F2F2F",
  secondaryText: "#6B6B6B",
  accent: "#AEBDAF",
  danger: "#D97373",
};

const springConfig: WithSpringConfig = {
  damping: 20,
  mass: 0.5,
  stiffness: 200,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const CARD_MARGIN_HORIZONTAL = 16;
const CARD_INNER_PADDING = 14;
const CARD_BORDER_RADIUS = 16;
const PHOTO_BORDER_RADIUS = 12;
const THUMBNAIL_SIZE = 28;
const THUMBNAIL_RADIUS = 6;
const THUMBNAIL_SPACING = 6;
const MAX_THUMBNAILS = 4;
const CARD_SPACING = 16;
const DELETE_THRESHOLD = 80;
const DELETE_BUTTON_WIDTH = 70;

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

export function TimelineCard({ entry, onPress, onDelete }: TimelineCardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const translateX = useSharedValue(0);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showDeleteButton, setShowDeleteButton] = useState(false);
  const photoListRef = useRef<FlatList>(null);

  const cardWidth = screenWidth - CARD_MARGIN_HORIZONTAL * 2;
  const cardHeight = cardWidth * (2 / 3);
  const innerWidth = cardWidth - CARD_INNER_PADDING * 2;
  const innerHeight = cardHeight - CARD_INNER_PADDING * 2;

  const photoColumnWidth = innerWidth * 0.4;
  const textColumnWidth = innerWidth * 0.6;

  const mainPhotoHeight = innerHeight * 0.72;
  const thumbnailRowHeight = innerHeight * 0.28;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: scale.value }
    ],
    opacity: opacity.value,
  }));

  const deleteButtonStyle = useAnimatedStyle(() => ({
    opacity: translateX.value < -20 ? 1 : 0,
  }));

  const handlePressIn = () => {
    if (translateX.value === 0) {
      scale.value = withSpring(0.98, springConfig);
      opacity.value = withSpring(0.9, springConfig);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
    opacity.value = withSpring(1, springConfig);
  };

  const handlePress = () => {
    if (translateX.value < -20) {
      translateX.value = withSpring(0, springConfig);
      setShowDeleteButton(false);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const setDeleteVisible = (visible: boolean) => {
    setShowDeleteButton(visible);
  };

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((event) => {
      const newX = Math.min(0, Math.max(-DELETE_THRESHOLD, event.translationX));
      translateX.value = newX;
    })
    .onEnd((event) => {
      if (event.translationX < -DELETE_THRESHOLD / 2) {
        translateX.value = withSpring(-DELETE_BUTTON_WIDTH, springConfig);
        runOnJS(setDeleteVisible)(true);
        runOnJS(triggerHaptic)();
      } else {
        translateX.value = withSpring(0, springConfig);
        runOnJS(setDeleteVisible)(false);
      }
    });

  const handleDeletePress = () => {
    Alert.alert(
      "Delete this day?",
      "This will permanently remove all content for this day.",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            translateX.value = withSpring(0, springConfig);
            setShowDeleteButton(false);
          },
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            onDelete?.();
          },
        },
      ]
    );
  };

  const handlePhotoScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / photoColumnWidth);
    if (index !== currentPhotoIndex && index >= 0 && index < (entry.photos?.length || 0)) {
      setCurrentPhotoIndex(index);
    }
  };

  const handleThumbnailPress = (index: number) => {
    setCurrentPhotoIndex(index);
    photoListRef.current?.scrollToIndex({ index, animated: true });
  };

  const hasPhotos = entry.photos && entry.photos.length > 0;
  const photoCount = entry.photos?.length || 0;
  const thumbnailsToShow = Math.min(photoCount, MAX_THUMBNAILS);
  const extraPhotos = photoCount - MAX_THUMBNAILS;

  const renderPhotoItem = ({ item }: { item: string }) => (
    <View style={[styles.photoSlide, { width: photoColumnWidth, height: mainPhotoHeight }]}>
      <Image
        source={{ uri: item }}
        style={styles.mainPhoto}
        contentFit="contain"
      />
    </View>
  );

  return (
    <View style={[styles.cardWrapper, { marginHorizontal: CARD_MARGIN_HORIZONTAL }]}>
      {/* Delete Button (behind the card) */}
      <Animated.View style={[styles.deleteButtonContainer, deleteButtonStyle]}>
        <Pressable
          style={styles.deleteButton}
          onPress={handleDeletePress}
          testID={`delete-card-${entry.id}`}
        >
          <Feather name="trash-2" size={22} color="#FFFFFF" />
        </Pressable>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <AnimatedPressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={[
            styles.card,
            {
              width: cardWidth,
              height: cardHeight,
            },
            animatedStyle,
          ]}
          testID={`timeline-card-${entry.id}`}
        >
          <View style={styles.cardContent}>
            {/* Left Column - Photos (40%) */}
            <View style={[styles.photoColumn, { width: photoColumnWidth }]}>
              {/* Main Photo with swipe */}
              <View style={[styles.mainPhotoContainer, { height: mainPhotoHeight }]}>
                {hasPhotos ? (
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
                      length: photoColumnWidth,
                      offset: photoColumnWidth * index,
                      index,
                    })}
                  />
                ) : (
                  <View style={styles.photoPlaceholder} />
                )}
              </View>

              {/* Thumbnail Row */}
              {hasPhotos && photoCount > 1 ? (
                <View style={[styles.thumbnailRow, { height: thumbnailRowHeight }]}>
                  {entry.photos.slice(0, thumbnailsToShow).map((uri, index) => (
                    <Pressable
                      key={index}
                      onPress={() => handleThumbnailPress(index)}
                      style={[
                        styles.thumbnailWrapper,
                        currentPhotoIndex === index && styles.thumbnailActive,
                      ]}
                    >
                      <Image
                        source={{ uri }}
                        style={styles.thumbnail}
                        contentFit="cover"
                      />
                      {index === MAX_THUMBNAILS - 1 && extraPhotos > 0 ? (
                        <View style={styles.thumbnailOverlay}>
                          <ThemedText style={styles.thumbnailOverlayText}>
                            +{extraPhotos}
                          </ThemedText>
                        </View>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Right Column - Text (60%) */}
            <View style={[styles.textColumn, { width: textColumnWidth }]}>
              <ThemedText
                style={styles.dateText}
                numberOfLines={1}
              >
                {formatDisplayDate(entry.date)}
              </ThemedText>

              {entry.headline?.trim() ? (
                <ThemedText
                  style={styles.headlineText}
                  numberOfLines={1}
                >
                  {entry.headline}
                </ThemedText>
              ) : null}

              {entry.content?.trim() ? (
                <ThemedText
                  style={styles.bodyText}
                  numberOfLines={3}
                >
                  {entry.content}
                </ThemedText>
              ) : null}
            </View>
          </View>
        </AnimatedPressable>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    marginBottom: CARD_SPACING,
    position: "relative",
  },
  deleteButtonContainer: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: CARD_SPACING,
    width: DELETE_BUTTON_WIDTH,
    justifyContent: "center",
    alignItems: "center",
    borderTopRightRadius: CARD_BORDER_RADIUS,
    borderBottomRightRadius: CARD_BORDER_RADIUS,
    backgroundColor: COLORS.danger,
  },
  deleteButton: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: CARD_BORDER_RADIUS,
    overflow: "hidden",
  },
  cardContent: {
    flex: 1,
    flexDirection: "row",
    padding: CARD_INNER_PADDING,
  },
  photoColumn: {
    justifyContent: "flex-start",
  },
  mainPhotoContainer: {
    width: "100%",
    borderRadius: PHOTO_BORDER_RADIUS,
    overflow: "hidden",
    backgroundColor: COLORS.screenBackground,
  },
  photoSlide: {
    justifyContent: "center",
    alignItems: "center",
  },
  mainPhoto: {
    width: "100%",
    height: "100%",
  },
  photoPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: COLORS.screenBackground,
  },
  thumbnailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: THUMBNAIL_SPACING,
    gap: THUMBNAIL_SPACING,
  },
  thumbnailWrapper: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: THUMBNAIL_RADIUS,
    overflow: "hidden",
    backgroundColor: COLORS.screenBackground,
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbnailActive: {
    borderColor: COLORS.accent,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
  },
  thumbnailOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  thumbnailOverlayText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  textColumn: {
    paddingLeft: CARD_INNER_PADDING,
    justifyContent: "flex-start",
  },
  dateText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    marginBottom: 6,
  },
  headlineText: {
    fontSize: 17,
    color: COLORS.primaryText,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
    marginBottom: 6,
    lineHeight: 22,
  },
  bodyText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    lineHeight: 20,
  },
});
