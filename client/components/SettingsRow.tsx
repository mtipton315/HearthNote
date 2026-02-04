import React, { ReactNode } from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";

interface SettingsRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  icon?: keyof typeof Feather.glyphMap;
  rightElement?: ReactNode;
  showChevron?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SettingsRow({
  label,
  value,
  onPress,
  icon,
  rightElement,
  showChevron = true,
}: SettingsRowProps) {
  const { theme } = useTheme();
  const backgroundColor = useSharedValue("transparent");

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: backgroundColor.value,
  }));

  const handlePressIn = () => {
    backgroundColor.value = withTiming(theme.backgroundSecondary, {
      duration: 100,
    });
  };

  const handlePressOut = () => {
    backgroundColor.value = withTiming("transparent", { duration: 200 });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      style={[styles.row, animatedStyle]}
    >
      <View style={styles.leftContent}>
        {icon ? (
          <View
            style={[styles.iconContainer, { backgroundColor: theme.accent }]}
          >
            <Feather name={icon} size={18} color={theme.buttonText} />
          </View>
        ) : null}
        <ThemedText type="body" style={styles.label}>
          {label}
        </ThemedText>
      </View>
      <View style={styles.rightContent}>
        {value ? (
          <ThemedText
            type="body"
            style={[styles.value, { color: theme.textSecondary }]}
          >
            {value}
          </ThemedText>
        ) : null}
        {rightElement}
        {onPress && showChevron ? (
          <Feather
            name="chevron-right"
            size={20}
            color={theme.textSecondary}
            style={styles.chevron}
          />
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.sm,
  },
  leftContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  label: {
    flex: 1,
  },
  rightContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  value: {
    marginRight: Spacing.xs,
  },
  chevron: {
    marginLeft: Spacing.xs,
  },
});
