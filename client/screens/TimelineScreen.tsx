import React, { useMemo, useState, useRef, useEffect } from "react";
import { StyleSheet, View, FlatList, RefreshControl, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { TimelineCard } from "@/components/TimelineCard";
import { CalendarModal } from "@/components/CalendarModal";
import { useTheme } from "@/hooks/useTheme";
import { useEntries, Entry } from "@/context/EntriesContext";
import { Spacing, Fonts } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const HEADER_HEIGHT = 64;

export default function TimelineScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { entries, isLoading, refreshEntries, getDatesWithEntries } = useEntries();
  const [showCalendar, setShowCalendar] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [entries]);

  useEffect(() => {
    if (sortedEntries.length > 0 && flatListRef.current) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }, 100);
    }
  }, []);

  const handleOpenEntry = (entryId: string) => {
    navigation.navigate("EntryDetail", { entryId });
  };

  const handleSelectDate = (date: string) => {
    const entry = entries.find(e => e.date === date);
    if (entry) {
      navigation.navigate("EntryDetail", { entryId: entry.id });
    }
  };

  const datesWithEntries = getDatesWithEntries();

  const renderItem = ({ item, index }: { item: Entry; index: number }) => (
    <Animated.View entering={FadeInUp.delay(index * 30).duration(300)}>
      <TimelineCard entry={item} onPress={() => handleOpenEntry(item.id)} />
    </Animated.View>
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <ThemedText
        type="body"
        style={[styles.emptyText, { color: theme.textSecondary }]}
      >
        Your timeline will grow as you keep days.
      </ThemedText>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top,
            backgroundColor: theme.backgroundRoot,
          },
        ]}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerSpacer} />
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText type="h4" serif style={styles.headerTitle}>
              Timeline
            </ThemedText>
          </Animated.View>
          <Pressable
            style={styles.calendarButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCalendar(true);
            }}
          >
            <Feather name="calendar" size={24} color={theme.text} />
          </Pressable>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={sortedEntries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmptyComponent}
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom: tabBarHeight + Spacing["2xl"],
          },
          sortedEntries.length === 0 && styles.emptyContent,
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
        onContentSizeChange={() => {
          if (sortedEntries.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: false });
          }
        }}
      />

      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        onSelectDate={handleSelectDate}
        datesWithEntries={datesWithEntries}
        selectedDate=""
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    zIndex: 10,
  },
  headerContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    textAlign: "center",
    fontSize: 22,
  },
  calendarButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing["3xl"],
  },
  emptyText: {
    textAlign: "center",
    lineHeight: 24,
    fontFamily: Fonts.sans.regular,
  },
});
