import React, { useCallback } from "react";
import { StyleSheet, View, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import Animated, {
  FadeInDown,
  useAnimatedScrollHandler,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { EntryCard } from "@/components/EntryCard";
import { EmptyState } from "@/components/EmptyState";
import { FloatingButton } from "@/components/FloatingButton";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function formatTodayDate(): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return new Date().toLocaleDateString("en-US", options);
}

function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { entries, isLoading, getEntryByDate, refreshEntries } = useEntries();

  const todayDate = getTodayDateString();
  const todayEntry = getEntryByDate(todayDate);

  const handleAddEntry = () => {
    if (todayEntry) {
      navigation.navigate("EntryEditor", { entryId: todayEntry.id });
    } else {
      navigation.navigate("EntryEditor", { date: todayDate });
    }
  };

  const handleOpenEntry = () => {
    if (todayEntry) {
      navigation.navigate("EntryDetail", { entryId: todayEntry.id });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing["5xl"] + 56,
          },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshEntries}
            tintColor={theme.textSecondary}
          />
        }
      >
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <ThemedText
            type="h2"
            serif
            style={[styles.dateHeader, { color: theme.text }]}
          >
            {formatTodayDate()}
          </ThemedText>
        </Animated.View>

        {todayEntry ? (
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <EntryCard
              entry={todayEntry}
              onPress={handleOpenEntry}
              showDate={false}
            />
          </Animated.View>
        ) : (
          <View style={styles.emptyContainer}>
            <EmptyState
              image={require("../../assets/images/empty-today.png")}
              title="Begin your day"
              subtitle="Take a moment to capture what's on your mind. Your thoughts are safe here."
            />
          </View>
        )}
      </Animated.ScrollView>

      <FloatingButton
        onPress={handleAddEntry}
        icon={todayEntry ? "edit-2" : "plus"}
        style={[
          styles.fab,
          {
            bottom: tabBarHeight + Spacing.lg,
            right: Spacing.lg,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  dateHeader: {
    marginBottom: Spacing["2xl"],
  },
  emptyContainer: {
    flex: 1,
    minHeight: 400,
  },
  fab: {
    position: "absolute",
  },
});
