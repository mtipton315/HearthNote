import React, { useLayoutEffect } from "react";
import { StyleSheet, View, Alert, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { PhotoArea } from "@/components/PhotoArea";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = RouteProp<RootStackParamList, "EntryDetail">;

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

export default function EntryDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { getEntryById, deleteEntry } = useEntries();

  const entry = getEntryById(route.params.entryId);

  const handleEdit = () => {
    if (entry) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      navigation.navigate("EntryEditor", { entryId: entry.id });
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Entry",
      "Are you sure you want to delete this entry? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (entry) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              await deleteEntry(entry.id);
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <HeaderButton
          onPress={() => navigation.goBack()}
          pressColor="transparent"
          pressOpacity={0.7}
        >
          <Feather name="x" size={24} color={theme.text} />
        </HeaderButton>
      ),
      headerRight: () => (
        <View style={styles.headerRight}>
          <HeaderButton
            onPress={handleEdit}
            pressColor="transparent"
            pressOpacity={0.7}
            style={styles.headerButton}
          >
            <Feather name="edit-2" size={20} color={theme.accent} />
          </HeaderButton>
          <HeaderButton
            onPress={handleDelete}
            pressColor="transparent"
            pressOpacity={0.7}
          >
            <Feather name="trash-2" size={20} color={theme.textSecondary} />
          </HeaderButton>
        </View>
      ),
    });
  }, [navigation, theme, entry]);

  if (!entry) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: theme.backgroundRoot },
        ]}
      >
        <ThemedText type="body" style={{ color: theme.textSecondary }}>
          Entry not found
        </ThemedText>
      </View>
    );
  }

  const hasPhotos = entry.photos && entry.photos.length > 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeInDown.duration(400)}>
        <ThemedText type="h3" serif style={styles.date}>
          {formatDisplayDate(entry.date)}
        </ThemedText>
      </Animated.View>

      {hasPhotos ? (
        <Animated.View
          entering={FadeIn.delay(100).duration(400)}
          style={styles.photoContainer}
        >
          <PhotoArea photos={entry.photos} isEditing={false} />
        </Animated.View>
      ) : null}

      {entry.content.trim() ? (
        <Animated.View entering={FadeIn.delay(200).duration(400)}>
          <ThemedText type="body" style={styles.entryContent}>
            {entry.content}
          </ThemedText>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerButton: {
    marginRight: Spacing.md,
  },
  date: {
    marginBottom: Spacing["2xl"],
  },
  photoContainer: {
    marginBottom: Spacing["2xl"],
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  entryContent: {
    lineHeight: 28,
  },
});
