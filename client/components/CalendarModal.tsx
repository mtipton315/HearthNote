import React, { useState, useMemo } from "react";
import {
  StyleSheet,
  View,
  Modal,
  Pressable,
  ScrollView,
  Dimensions,
} from "react-native";
import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeIn, FadeOut, SlideInUp } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Fonts } from "@/constants/theme";

interface CalendarModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectDate: (date: string) => void;
  datesWithEntries: string[];
  selectedDate: string;
  showDots?: boolean;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CELL_SIZE = (SCREEN_WIDTH - Spacing.lg * 2 - Spacing["2xl"] * 2) / 7;

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function formatDateString(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function CalendarModal({
  visible,
  onClose,
  onSelectDate,
  datesWithEntries,
  selectedDate,
  showDots = true,
}: CalendarModalProps) {
  const { theme, isDark } = useTheme();
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const daysInMonth = useMemo(
    () => getDaysInMonth(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const firstDay = useMemo(
    () => getFirstDayOfMonth(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const entryDatesSet = useMemo(
    () => new Set(datesWithEntries),
    [datesWithEntries]
  );

  const handlePrevMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const dateStr = formatDateString(viewYear, viewMonth, day);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSelectDate(dateStr);
    onClose();
  };

  const renderDays = () => {
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(<View key={`empty-${i}`} style={styles.cell} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = formatDateString(viewYear, viewMonth, day);
      const hasEntry = entryDatesSet.has(dateStr);
      const isSelected = dateStr === selectedDate;
      const isToday =
        day === today.getDate() &&
        viewMonth === today.getMonth() &&
        viewYear === today.getFullYear();

      cells.push(
        <Pressable
          key={day}
          style={[
            styles.cell,
            isSelected && { backgroundColor: theme.accent },
          ]}
          onPress={() => handleSelectDay(day)}
        >
          <ThemedText
            type="body"
            style={[
              styles.dayText,
              { color: isSelected ? theme.buttonText : theme.text },
              isToday && !isSelected && { color: theme.accent },
            ]}
          >
            {day}
          </ThemedText>
          {hasEntry && showDots ? (
            <View
              style={[
                styles.dot,
                {
                  backgroundColor: isSelected
                    ? theme.buttonText
                    : theme.accent,
                },
              ]}
            />
          ) : null}
        </Pressable>
      );
    }

    return cells;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(200)}
        style={styles.overlay}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <BlurView
            intensity={20}
            tint={isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
        </Pressable>

        <Animated.View
          entering={SlideInUp.springify().damping(20)}
          style={[
            styles.modal,
            {
              backgroundColor: theme.backgroundRoot,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          <View style={styles.header}>
            <Pressable
              onPress={handlePrevMonth}
              style={styles.navButton}
              hitSlop={12}
            >
              <Feather name="chevron-left" size={24} color={theme.text} />
            </Pressable>
            <ThemedText type="h4" serif style={styles.monthTitle}>
              {MONTHS[viewMonth]} {viewYear}
            </ThemedText>
            <Pressable
              onPress={handleNextMonth}
              style={styles.navButton}
              hitSlop={12}
            >
              <Feather name="chevron-right" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.weekHeader}>
            {DAYS.map((day) => (
              <View key={day} style={styles.cell}>
                <ThemedText
                  type="small"
                  style={[styles.weekDay, { color: theme.textSecondary }]}
                >
                  {day}
                </ThemedText>
              </View>
            ))}
          </View>

          <View style={styles.daysGrid}>{renderDays()}</View>

          <Pressable
            style={[styles.closeButton, { borderTopColor: theme.cardBorder }]}
            onPress={onClose}
          >
            <ThemedText type="link" style={{ color: theme.accent }}>
              Close
            </ThemedText>
          </Pressable>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modal: {
    width: SCREEN_WIDTH - Spacing.lg * 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  navButton: {
    padding: Spacing.xs,
  },
  monthTitle: {
    textAlign: "center",
  },
  weekHeader: {
    flexDirection: "row",
    paddingHorizontal: Spacing.md,
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: CELL_SIZE / 2,
  },
  weekDay: {
    textAlign: "center",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  dayText: {
    textAlign: "center",
    fontFamily: Fonts.sans.regular,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  closeButton: {
    paddingVertical: Spacing.lg,
    alignItems: "center",
    borderTopWidth: 1,
  },
});
