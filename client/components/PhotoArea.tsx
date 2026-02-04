import React, { useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Pressable,
  ScrollView,
  Dimensions,
  FlatList,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface PhotoAreaProps {
  photos: string[];
  isEditing: boolean;
  onAddPhoto?: () => void;
  onRemovePhoto?: (index: number) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const PHOTO_WIDTH = SCREEN_WIDTH - Spacing.lg * 2 - Spacing.lg * 2;
const PHOTO_HEIGHT = PHOTO_WIDTH * (3 / 4);
const THUMBNAIL_SIZE = 48;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PhotoArea({
  photos,
  isEditing,
  onAddPhoto,
  onRemovePhoto,
}: PhotoAreaProps) {
  const { theme } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleThumbnailPress = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveIndex(index);
    flatListRef.current?.scrollToIndex({ index, animated: true });
  };

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / PHOTO_WIDTH);
    if (index !== activeIndex && index >= 0 && index < photos.length) {
      setActiveIndex(index);
    }
  };

  const handlePrevPhoto = () => {
    if (activeIndex > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const newIndex = activeIndex - 1;
      setActiveIndex(newIndex);
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
    }
  };

  const handleNextPhoto = () => {
    if (activeIndex < photos.length - 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const newIndex = activeIndex + 1;
      setActiveIndex(newIndex);
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
    }
  };

  if (photos.length === 0) {
    return (
      <Pressable
        style={[
          styles.emptyPhotoArea,
          {
            backgroundColor: theme.backgroundSecondary,
            height: PHOTO_HEIGHT,
          },
        ]}
        onPress={isEditing ? onAddPhoto : undefined}
      >
        <Feather
          name={isEditing ? "camera" : "image"}
          size={48}
          color={theme.textSecondary}
        />
        {isEditing ? (
          <Animated.Text
            style={[styles.addPhotoText, { color: theme.textSecondary }]}
          >
            Add a photo
          </Animated.Text>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.mainPhotoContainer}>
        <FlatList
          ref={flatListRef}
          data={photos}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          keyExtractor={(_, index) => index.toString()}
          getItemLayout={(_, index) => ({
            length: PHOTO_WIDTH,
            offset: PHOTO_WIDTH * index,
            index,
          })}
          renderItem={({ item, index }) => (
            <View style={[styles.photoWrapper, { width: PHOTO_WIDTH }]}>
              <Image
                source={{ uri: item }}
                style={[styles.mainPhoto, { height: PHOTO_HEIGHT }]}
                contentFit="cover"
                transition={200}
              />
              {isEditing ? (
                <Pressable
                  style={[
                    styles.removeButton,
                    { backgroundColor: theme.text },
                  ]}
                  onPress={() => onRemovePhoto?.(index)}
                >
                  <Feather name="x" size={16} color={theme.backgroundRoot} />
                </Pressable>
              ) : null}
            </View>
          )}
        />

        {photos.length > 1 ? (
          <>
            {activeIndex > 0 ? (
              <Pressable
                style={[styles.navArrow, styles.navArrowLeft]}
                onPress={handlePrevPhoto}
              >
                <View
                  style={[
                    styles.arrowBackground,
                    { backgroundColor: theme.backgroundRoot },
                  ]}
                >
                  <Feather name="chevron-left" size={20} color={theme.text} />
                </View>
              </Pressable>
            ) : null}
            {activeIndex < photos.length - 1 ? (
              <Pressable
                style={[styles.navArrow, styles.navArrowRight]}
                onPress={handleNextPhoto}
              >
                <View
                  style={[
                    styles.arrowBackground,
                    { backgroundColor: theme.backgroundRoot },
                  ]}
                >
                  <Feather name="chevron-right" size={20} color={theme.text} />
                </View>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </View>

      {photos.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnailContainer}
        >
          {photos.map((photo, index) => (
            <Pressable
              key={index}
              onPress={() => handleThumbnailPress(index)}
              style={[
                styles.thumbnail,
                {
                  borderColor:
                    index === activeIndex ? theme.accent : "transparent",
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
                { backgroundColor: theme.backgroundSecondary },
              ]}
              onPress={onAddPhoto}
            >
              <Feather name="plus" size={20} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </ScrollView>
      ) : isEditing ? (
        <Pressable
          style={[
            styles.addMoreButton,
            { backgroundColor: theme.backgroundSecondary },
          ]}
          onPress={onAddPhoto}
        >
          <Feather name="plus" size={16} color={theme.textSecondary} />
          <Animated.Text
            style={[styles.addMoreText, { color: theme.textSecondary }]}
          >
            Add more photos
          </Animated.Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  mainPhotoContainer: {
    position: "relative",
  },
  photoWrapper: {
    position: "relative",
  },
  mainPhoto: {
    width: "100%",
    borderTopLeftRadius: BorderRadius.md,
    borderTopRightRadius: BorderRadius.md,
  },
  emptyPhotoArea: {
    width: "100%",
    borderTopLeftRadius: BorderRadius.md,
    borderTopRightRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  addPhotoText: {
    marginTop: Spacing.sm,
    fontSize: 14,
  },
  navArrow: {
    position: "absolute",
    top: "50%",
    marginTop: -16,
    zIndex: 10,
  },
  navArrowLeft: {
    left: Spacing.sm,
  },
  navArrowRight: {
    right: Spacing.sm,
  },
  arrowBackground: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.9,
  },
  removeButton: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  thumbnailContainer: {
    flexDirection: "row",
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
  },
  thumbnail: {
    width: THUMBNAIL_SIZE,
    height: THUMBNAIL_SIZE,
    borderRadius: Spacing.xs,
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
    borderRadius: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  addMoreButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.sm,
    marginTop: Spacing.sm,
    borderRadius: Spacing.xs,
    gap: Spacing.xs,
  },
  addMoreText: {
    fontSize: 14,
  },
});
