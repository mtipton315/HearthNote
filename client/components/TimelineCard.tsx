import React, { useState, useRef } from "react";
import {
  StyleSheet,
  Pressable,
  View,
  useWindowDimensions,
  FlatList,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Fonts, Shadows } from "@/constants/theme";
import { Entry } from "@/context/EntriesContext";

interface TimelineCardProps {
  entry: Entry;
  onPress?: () => void;
}

const COLORS = {
  cardBackground: "#EEEAE3",
  screenBackground: "#F6F4EF",
  primaryText: "#2F2F2F",
  secondaryText: "#8E8A83",
  accent: "#AEBDAF",
  photoPlaceholder: "#E5E2DC",
  divider: "#DDD9D2",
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
const CARD_BORDER_RADIUS = 18;
const PHOTO_BORDER_RADIUS = 12;
const THUMBNAIL_SIZE = 28;
const THUMBNAIL_RADIUS = 6;
const THUMBNAIL_SPACING = 6;
const MAX_THUMBNAILS = 4;
const CARD_SPACING = 14;

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isToday = date.toDateString() === today.toDateString();
  const isYesterday = date.toDateString() === yesterday.toDateString();

  if (isToday) return "Today";
  if (isYesterday) return "Yesterday";

  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

function getRelativeDay(dateStr: string): string | null {
  const date = new Date(dateStr + "T12:00:00");
  const today = new Date();
  const diffTime = today.getTime() - date.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 1) return null;
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 14) return "1 week ago";
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 60) return "1 month ago";
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

export function TimelineCard({ entry, onPress }: TimelineCardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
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
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, springConfig);
    opacity.value = withSpring(0.92, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
    opacity.value = withSpring(1, springConfig);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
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
  const hasHeadline = entry.headline?.trim();
  const hasContent = entry.content?.trim();
  const relativeDay = getRelativeDay(entry.date);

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
          Shadows.card,
          animatedStyle,
        ]}
        testID={`timeline-card-${entry.id}`}
      >
        <View style={styles.cardContent}>
          <View style={[styles.photoColumn, { width: photoColumnWidth }]}>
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
                <View style={styles.photoPlaceholder}>
                  <Feather name="image" size={22} color={COLORS.secondaryText} style={{ opacity: 0.4 }} />
                </View>
              )}
            </View>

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

          <View style={[styles.textColumn, { width: textColumnWidth }]}>
            <View style={styles.dateRow}>
              <ThemedText style={styles.dateText} numberOfLines={1}>
                {formatDisplayDate(entry.date)}
              </ThemedText>
              {relativeDay ? (
                <ThemedText style={styles.relativeText} numberOfLines={1}>
                  {relativeDay}
                </ThemedText>
              ) : null}
            </View>

            {hasHeadline ? (
              <ThemedText style={styles.headlineText} numberOfLines={2}>
                {entry.headline}
              </ThemedText>
            ) : null}

            {hasContent ? (
              <ThemedText
                style={[
                  styles.bodyText,
                  !hasHeadline && styles.bodyTextNoHeadline,
                ]}
                numberOfLines={hasHeadline ? 2 : 3}
              >
                {entry.content}
              </ThemedText>
            ) : null}

            {!hasHeadline && !hasContent ? (
              <ThemedText style={styles.emptyEntryText}>
                A day remembered
              </ThemedText>
            ) : null}

            {hasPhotos && photoCount > 1 ? (
              <View style={styles.photoCountBadge}>
                <Feather name="image" size={11} color={COLORS.secondaryText} />
                <ThemedText style={styles.photoCountText}>{photoCount}</ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    marginBottom: CARD_SPACING,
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
    backgroundColor: COLORS.photoPlaceholder,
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
    backgroundColor: COLORS.photoPlaceholder,
    alignItems: "center",
    justifyContent: "center",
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
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  dateText: {
    fontSize: 13,
    color: COLORS.accent,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  relativeText: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    opacity: 0.7,
  },
  headlineText: {
    fontSize: 16,
    color: COLORS.primaryText,
    fontFamily: Fonts.serif.regular,
    marginBottom: 5,
    lineHeight: 21,
  },
  bodyText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    lineHeight: 19,
  },
  bodyTextNoHeadline: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyEntryText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    fontStyle: "italic",
    opacity: 0.6,
  },
  photoCountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: "auto",
    paddingTop: 4,
  },
  photoCountText: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
  },
});
