import React, { useMemo, useState, useRef, useEffect } from "react";
import { StyleSheet, View, FlatList, RefreshControl, Pressable, SectionList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInUp, FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { TimelineCard } from "@/components/TimelineCard";
import { CalendarModal } from "@/components/CalendarModal";
import { ExpandedDayModal } from "@/components/ExpandedDayModal";
import { useEntries, Entry } from "@/context/EntriesContext";
import { useSettings } from "@/context/SettingsContext";
import { Fonts, Shadows, Spacing } from "@/constants/theme";

const COLORS = {
  background: "#F6F4EF",
  cardBackground: "#EEEAE3",
  primaryText: "#2F2F2F",
  secondaryText: "#8E8A83",
  icon: "#5F6B5B",
  accent: "#AEBDAF",
  divider: "#E4DED7",
};

const HEADER_HEIGHT = 72;

type Section = {
  title: string;
  data: Entry[];
};

function formatMonthYear(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export default function TimelineScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { entries, isLoading, refreshEntries, getDatesWithEntries, getEntryById } = useEntries();
  const { settings } = useSettings();
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null);
  const sectionListRef = useRef<SectionList<Entry, Section>>(null);

  const sections = useMemo(() => {
    const sorted = [...entries].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const grouped: Record<string, Entry[]> = {};
    sorted.forEach((entry) => {
      const key = formatMonthYear(entry.date);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(entry);
    });

    return Object.entries(grouped).map(([title, data]) => ({ title, data }));
  }, [entries]);

  const entryCount = entries.length;

  const handleOpenEntry = (entryId: string) => {
    const entry = getEntryById(entryId);
    if (entry) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectedEntry(entry);
    }
  };

  const handleSelectDate = (date: string) => {
    const entry = entries.find((e) => e.date === date);
    if (entry) {
      setSelectedEntry(entry);
    }
    setShowCalendar(false);
  };

  const handleCloseExpandedModal = () => {
    setSelectedEntry(null);
  };

  const datesWithEntries = getDatesWithEntries();

  const renderItem = ({ item, index }: { item: Entry; index: number }) => (
    <Animated.View entering={FadeInUp.delay(index * 40).duration(350)}>
      <TimelineCard entry={item} onPress={() => handleOpenEntry(item.id)} />
    </Animated.View>
  );

  const renderSectionHeader = ({ section }: any) => (
    <Animated.View entering={FadeIn.duration(400)} style={styles.sectionHeaderContainer}>
      <View style={styles.sectionHeaderLine} />
      <ThemedText style={styles.sectionHeaderText}>{section.title}</ThemedText>
      <View style={styles.sectionHeaderLine} />
    </Animated.View>
  );

  const renderEmptyComponent = () => (
    <Animated.View entering={FadeInDown.duration(500)} style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Feather name="book-open" size={32} color={COLORS.accent} />
      </View>
      <ThemedText style={styles.emptyTitle}>
        No memories yet
      </ThemedText>
      <ThemedText style={styles.emptySubtitle}>
        Days you remember will appear here,{"\n"}building your personal timeline
      </ThemedText>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            {entryCount > 0 ? (
              <Animated.View entering={FadeIn.duration(400)} style={styles.countPill}>
                <ThemedText style={styles.countText}>
                  {entryCount} {entryCount === 1 ? "memory" : "memories"}
                </ThemedText>
              </Animated.View>
            ) : (
              <View style={styles.headerSpacer} />
            )}
          </View>
          <Animated.View entering={FadeIn.duration(400)}>
            <ThemedText style={styles.headerTitle}>Timeline</ThemedText>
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

      {entries.length > 0 ? (
        <SectionList
          ref={sectionListRef}
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          ListFooterComponent={
            entryCount > 0 ? (
              <Animated.View entering={FadeIn.delay(200).duration(400)} style={styles.footerContainer}>
                <View style={styles.footerDot} />
                <ThemedText style={styles.footerText}>
                  You're here
                </ThemedText>
              </Animated.View>
            ) : null
          }
          contentContainerStyle={[
            styles.content,
            { paddingBottom: tabBarHeight + 24 },
          ]}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshEntries}
              tintColor={COLORS.secondaryText}
            />
          }
        />
      ) : (
        <View style={[styles.emptyWrapper, { paddingBottom: tabBarHeight }]}>
          {renderEmptyComponent()}
        </View>
      )}

      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        onSelectDate={handleSelectDate}
        datesWithEntries={datesWithEntries}
        selectedDate=""
        showDots={settings.showCalendarDots}
      />

      <ExpandedDayModal
        visible={selectedEntry !== null}
        entry={selectedEntry}
        onClose={handleCloseExpandedModal}
      />
    </View>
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
  headerLeft: {
    width: 90,
    alignItems: "flex-start",
  },
  headerSpacer: {
    width: 90,
  },
  headerTitle: {
    fontSize: 22,
    color: COLORS.primaryText,
    fontFamily: Fonts.serif.regular,
    textAlign: "center",
  },
  countPill: {
    backgroundColor: COLORS.cardBackground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.medium,
    fontWeight: "500",
  },
  calendarButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingTop: 8,
  },
  sectionHeaderContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 14,
    gap: 12,
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.divider,
  },
  sectionHeaderText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontFamily: Fonts.serif.regular,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  emptyWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 48,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.cardBackground,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    color: COLORS.primaryText,
    fontFamily: Fonts.serif.regular,
    textAlign: "center",
    marginBottom: 8,
  },
  emptySubtitle: {
    textAlign: "center",
    lineHeight: 22,
    fontSize: 15,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
  },
  footerContainer: {
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 8,
    gap: 8,
  },
  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.secondaryText,
    fontFamily: Fonts.sans.regular,
    fontStyle: "italic",
  },
});
