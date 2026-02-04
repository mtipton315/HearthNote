import React from "react";
import { StyleSheet, Pressable, View, Dimensions } from "react-native";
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
import { Spacing, BorderRadius, Fonts } from "@/constants/theme";
import { Entry } from "@/context/EntriesContext";

interface TimelineCardProps {
  entry: Entry;
  onPress?: () => void;
}

const springConfig: WithSpringConfig = {
  damping: 20,
  mass: 0.5,
  stiffness: 200,
  overshootClamping: true,
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;
const PHOTO_HEIGHT = (CARD_WIDTH - Spacing.lg * 2) * (3 / 4);

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

export function TimelineCard({ entry, onPress }: TimelineCardProps) {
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
          style={styles.photo}
          contentFit="cover"
        />
      ) : null}
      
      <View style={styles.content}>
        <ThemedText
          type="body"
          serif
          style={[styles.date, { color: theme.text }]}
        >
          {formatDisplayDate(entry.date)}
        </ThemedText>
        
        {entry.headline?.trim() ? (
          <ThemedText
            type="body"
            style={[styles.headline, { color: theme.text }]}
            numberOfLines={1}
          >
            {entry.headline}
          </ThemedText>
        ) : null}
        
        {entry.content.trim() ? (
          <ThemedText
            type="body"
            style={[styles.preview, { color: theme.textSecondary }]}
            numberOfLines={2}
          >
            {entry.content}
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
    marginBottom: Spacing.lg,
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: PHOTO_HEIGHT,
    borderTopLeftRadius: BorderRadius.md,
    borderTopRightRadius: BorderRadius.md,
  },
  content: {
    padding: Spacing.lg,
  },
  date: {
    fontSize: 18,
    marginBottom: Spacing.xs,
    fontFamily: Fonts.serif.regular,
  },
  headline: {
    fontSize: 16,
    marginBottom: Spacing.xs,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  preview: {
    fontSize: 15,
    lineHeight: 21,
    fontFamily: Fonts.sans.regular,
  },
});
