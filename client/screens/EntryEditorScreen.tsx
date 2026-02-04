import React, { useState, useLayoutEffect, useRef } from "react";
import { StyleSheet, View, TextInput, Alert, Keyboard } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing, Fonts } from "@/constants/theme";
import { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteProps = RouteProp<RootStackParamList, "EntryEditor">;

function formatDisplayDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  };
  return date.toLocaleDateString("en-US", options);
}

export default function EntryEditorScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const { getEntryById, addEntry, updateEntry } = useEntries();
  const textInputRef = useRef<TextInput>(null);

  const existingEntry = route.params.entryId
    ? getEntryById(route.params.entryId)
    : undefined;

  const entryDate = existingEntry?.date || route.params.date || new Date().toISOString().split("T")[0];

  const [content, setContent] = useState(existingEntry?.content || "");
  const [isSaving, setIsSaving] = useState(false);

  const hasChanges = existingEntry
    ? content !== existingEntry.content
    : content.trim().length > 0;

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert("Empty Entry", "Please write something before saving.");
      return;
    }

    setIsSaving(true);
    Keyboard.dismiss();

    try {
      if (existingEntry) {
        await updateEntry(existingEntry.id, content.trim());
      } else {
        await addEntry(content.trim(), entryDate);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", "Failed to save entry. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (hasChanges) {
      Alert.alert(
        "Discard Changes",
        "You have unsaved changes. Are you sure you want to discard them?",
        [
          { text: "Keep Editing", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <HeaderButton
          onPress={handleClose}
          pressColor="transparent"
          pressOpacity={0.7}
        >
          <Feather name="x" size={24} color={theme.text} />
        </HeaderButton>
      ),
      headerRight: () => (
        <HeaderButton
          onPress={handleSave}
          pressColor="transparent"
          pressOpacity={0.7}
          disabled={isSaving || !content.trim()}
        >
          <ThemedText
            type="link"
            style={[
              styles.saveButton,
              {
                color: content.trim() ? theme.accent : theme.textSecondary,
                opacity: isSaving ? 0.5 : 1,
              },
            ]}
          >
            {isSaving ? "Saving..." : "Save"}
          </ThemedText>
        </HeaderButton>
      ),
    });
  }, [navigation, theme, content, isSaving, hasChanges]);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.duration(400)}>
          <ThemedText type="h3" serif style={styles.date}>
            {formatDisplayDate(entryDate)}
          </ThemedText>
        </Animated.View>

        <TextInput
          ref={textInputRef}
          style={[
            styles.textInput,
            {
              color: theme.text,
              fontFamily: Fonts.sans.regular,
            },
          ]}
          value={content}
          onChangeText={setContent}
          placeholder="What's on your mind today?"
          placeholderTextColor={theme.textSecondary}
          multiline
          autoFocus
          textAlignVertical="top"
          scrollEnabled={false}
        />
      </Animated.ScrollView>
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
  date: {
    marginBottom: Spacing["2xl"],
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 28,
    minHeight: 200,
  },
  saveButton: {
    fontWeight: "500",
  },
});
