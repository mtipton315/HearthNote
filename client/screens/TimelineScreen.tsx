import React, { useMemo, useState, useRef, useEffect } from "react";
import { StyleSheet, View, FlatList, RefreshControl, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { TimelineCard } from "@/components/TimelineCard";
import { CalendarModal } from "@/components/CalendarModal";
import { ExpandedDayModal } from "@/components/ExpandedDayModal";
import { useEntries, Entry } from "@/context/EntriesContext";
import { Fonts } from "@/constants/theme";

const COLORS = {
  background: "#F6F4EF",
  primaryText: "#2F2F2F",
  secondaryText: "#6B6B6B",
  icon: "#5F6B5B",
  accent: "#AEBDAF",
};

const HEADER_HEIGHT = 72;

export default function TimelineScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { entries, isLoading, refreshEntries, getDatesWithEntries, getEntryById, deleteEntry } = useEntries();
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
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
    const entry = getEntryById(entryId);
    if (entry) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedEntry(entry);
    }
  };

  const handleSelectDate = (date: string) => {
    const entry = entries.find(e => e.date === date);
    if (entry) {
      setSelectedEntry(entry);
    }
    setShowCalendar(false);
  };

  const handleCloseExpandedModal = () => {
    setSelectedEntry(null);
  };

  const handleDeleteEntry = async (entryId: string) => {
    await deleteEntry(entryId);
  };

  const datesWithEntries = getDatesWithEntries();

  const renderItem = ({ item, index }: { item: Entry; index: number }) => (
    <Animated.View entering={FadeInUp.delay(index * 30).duration(300)}>
      <TimelineCard 
        entry={item} 
        onPress={() => handleOpenEntry(item.id)} 
        onDelete={() => handleDeleteEntry(item.id)}
      />
    </Animated.View>
  );

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <ThemedText style={styles.emptyText}>
        Your timeline will grow as you keep days.
      </ThemedText>
    </View>
  );

  return (
    <GestureHandlerRootView style={styles.container}>
      {/* Static Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerSpacer} />
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText style={styles.headerTitle}>
              Timeline
            </ThemedText>
          </Animated.View>
          <Pressable
            style={styles.calendarButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCalendar(true);
            }}
            testID="timeline-calendar-button"
          >
            <Feather name="calendar" size={22} color={COLORS.icon} />
          </Pressable>
        </View>
      </View>

      {/* Timeline List */}
      <FlatList
        ref={flatListRef}
        data={sortedEntries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmptyComponent}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: tabBarHeight + 24 },
          sortedEntries.length === 0 && styles.emptyContent,
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshEntries}
            tintColor={COLORS.secondaryText}
          />
        }
        onContentSizeChange={() => {
          if (sortedEntries.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: false });
          }
        }}
      />

      {/* Calendar Modal */}
      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        onSelectDate={handleSelectDate}
        datesWithEntries={datesWithEntries}
        selectedDate=""
      />

      {/* Expanded Day Modal */}
      <ExpandedDayModal
        visible={selectedEntry !== null}
        entry={selectedEntry}
        onClose={handleCloseExpandedModal}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.background,
    zIndex: 10,
  },
  headerContent: {
    height: HEADER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  headerSpacer: {
    width: 44,
  },
  headerTitle: {
    fontSize: 22,
    color: COLORS.primaryText,
    fontFamily: Fonts.serif.regular,
    textAlign: "center",
  },
  calendarButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 0,
    paddingTop: 16,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 48,
  },
  emptyText: {
    textAlign: "center",
    lineHeight: 24,
    fontSize: 16,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
  },
});
