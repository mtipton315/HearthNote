import React from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Image } from "expo-image";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  WithSpringConfig,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows } from "@/constants/theme";
import { Entry } from "@/context/EntriesContext";

interface EntryCardProps {
  entry: Entry;
  onPress?: () => void;
  showDate?: boolean;
}

const springConfig: WithSpringConfig = {
  damping: 20,
  mass: 0.5,
  stiffness: 200,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

function getPreviewText(content: string, maxLength: number = 120): string {
  if (content.length <= maxLength) return content;
  return content.substring(0, maxLength).trim() + "...";
}

export function EntryCard({ entry, onPress, showDate = true }: EntryCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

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

  const hasPhoto = entry.photos && entry.photos.length > 0;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.cardBorder,
        },
        animatedStyle,
      ]}
    >
      {hasPhoto ? (
        <Image
          source={{ uri: entry.photos[0] }}
          style={styles.thumbnail}
          contentFit="cover"
        />
      ) : null}
      <View style={[styles.content, hasPhoto && styles.contentWithPhoto]}>
        {showDate ? (
          <ThemedText
            type="h4"
            serif
            style={[styles.date, { color: theme.text }]}
          >
            {formatDisplayDate(entry.date)}
          </ThemedText>
        ) : null}
        {entry.content.trim() ? (
          <ThemedText
            type="body"
            style={[styles.preview, { color: theme.textSecondary }]}
            numberOfLines={3}
          >
            {getPreviewText(entry.content)}
          </ThemedText>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
    overflow: "hidden",
    ...Shadows.card,
  },
  thumbnail: {
    width: "100%",
    height: 160,
  },
  content: {
    padding: Spacing.lg,
  },
  contentWithPhoto: {
    paddingTop: Spacing.md,
  },
  date: {
    marginBottom: Spacing.sm,
  },
  preview: {
    lineHeight: 24,
  },
});
