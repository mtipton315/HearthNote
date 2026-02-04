import React from "react";
import { StyleSheet, Pressable, View, Dimensions, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { Fonts } from "@/constants/theme";
import { Entry } from "@/context/EntriesContext";

interface TimelineCardProps {
  entry: Entry;
  onPress?: () => void;
}

const COLORS = {
  cardBackground: "#EEEAE3",
  screenBackground: "#F6F4EF",
  primaryText: "#2E2A26",
  secondaryText: "#6F6A63",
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
const THUMBNAIL_SIZE = 32;
const THUMBNAIL_RADIUS = 6;
const THUMBNAIL_SPACING = 6;
const MAX_THUMBNAILS = 4;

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

export function TimelineCard({ entry, onPress }: TimelineCardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const cardWidth = screenWidth - CARD_MARGIN_HORIZONTAL * 2;
  const cardHeight = cardWidth * (2 / 3);

  const textColumnWidth = (cardWidth - CARD_INNER_PADDING * 2) * 0.6;
  const photoColumnWidth = (cardWidth - CARD_INNER_PADDING * 2) * 0.4;
  const photoColumnHeight = cardHeight - CARD_INNER_PADDING * 2;

  const mainPhotoHeight = photoColumnHeight * 0.7;
  const thumbnailRowHeight = photoColumnHeight * 0.3;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, springConfig);
    opacity.value = withSpring(0.9, springConfig);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, springConfig);
    opacity.value = withSpring(1, springConfig);
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const hasPhotos = entry.photos && entry.photos.length > 0;
  const photoCount = entry.photos?.length || 0;
  const thumbnailsToShow = Math.min(photoCount, MAX_THUMBNAILS);
  const extraPhotos = photoCount - MAX_THUMBNAILS;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        {
          width: cardWidth,
          height: cardHeight,
          marginHorizontal: CARD_MARGIN_HORIZONTAL,
        },
        animatedStyle,
      ]}
      testID={`timeline-card-${entry.id}`}
    >
      <View style={styles.cardContent}>
        {/* Left Column - Text (60%) */}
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

        {/* Right Column - Photos (40%) */}
        <View style={[styles.photoColumn, { width: photoColumnWidth }]}>
          {/* Main Photo */}
          <View style={[styles.mainPhotoContainer, { height: mainPhotoHeight }]}>
            {hasPhotos ? (
              <Image
                source={{ uri: entry.photos[0] }}
                style={styles.mainPhoto}
                contentFit="contain"
              />
            ) : (
              <View style={styles.photoPlaceholder} />
            )}
          </View>

          {/* Thumbnail Row */}
          {hasPhotos && photoCount > 1 ? (
            <View style={[styles.thumbnailRow, { height: thumbnailRowHeight }]}>
              {entry.photos.slice(0, thumbnailsToShow).map((uri, index) => (
                <View key={index} style={styles.thumbnailWrapper}>
                  <Image
                    source={{ uri }}
                    style={styles.thumbnail}
                    contentFit="contain"
                  />
                  {index === MAX_THUMBNAILS - 1 && extraPhotos > 0 ? (
                    <View style={styles.thumbnailOverlay}>
                      <ThemedText style={styles.thumbnailOverlayText}>
                        +{extraPhotos}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: CARD_BORDER_RADIUS,
    marginBottom: 14,
    overflow: "hidden",
  },
  cardContent: {
    flex: 1,
    flexDirection: "row",
    padding: CARD_INNER_PADDING,
  },
  textColumn: {
    flex: 1,
    paddingRight: CARD_INNER_PADDING,
  },
  dateText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    marginBottom: 8,
  },
  headlineText: {
    fontSize: 18,
    color: COLORS.primaryText,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 15,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    lineHeight: 21,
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
    fontSize: 12,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
});
