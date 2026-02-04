import React, { useState, useLayoutEffect, useRef } from "react";
import { StyleSheet, View, TextInput, Alert, Keyboard, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HeaderButton } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";

import { ThemedText } from "@/components/ThemedText";
import { PhotoArea } from "@/components/PhotoArea";
import { useTheme } from "@/hooks/useTheme";
import { useEntries } from "@/context/EntriesContext";
import { Spacing, Fonts, BorderRadius } from "@/constants/theme";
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
  const [photos, setPhotos] = useState<string[]>(existingEntry?.photos || []);
  const [isSaving, setIsSaving] = useState(false);

  const hasChanges = existingEntry
    ? content !== existingEntry.content ||
      JSON.stringify(photos) !== JSON.stringify(existingEntry.photos || [])
    : content.trim().length > 0 || photos.length > 0;

  const handleAddPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newPhotos = result.assets.map((asset) => asset.uri);
      setPhotos([...photos, ...newPhotos]);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleRemovePhoto = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!content.trim() && photos.length === 0) {
      Alert.alert("Empty Entry", "Please add some content or photos before saving.");
      return;
    }

    setIsSaving(true);
    Keyboard.dismiss();

    try {
      if (existingEntry) {
        await updateEntry(existingEntry.id, content.trim(), photos);
      } else {
        await addEntry(content.trim(), photos, entryDate);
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
        "Discard changes?",
        "",
        [
          { text: "Go back", style: "cancel" },
          {
            text: "Leave without saving",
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
          disabled={isSaving || (!content.trim() && photos.length === 0)}
        >
          <ThemedText
            type="link"
            style={[
              styles.saveButton,
              {
                color: (content.trim() || photos.length > 0) ? theme.accent : theme.textSecondary,
                opacity: isSaving ? 0.5 : 1,
              },
            ]}
          >
            {isSaving ? "Saving..." : "Save"}
          </ThemedText>
        </HeaderButton>
      ),
    });
  }, [navigation, theme, content, photos, isSaving, hasChanges]);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <ScrollView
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

        <View style={styles.photoContainer}>
          <PhotoArea
            photos={photos}
            isEditing={true}
            onAddPhoto={handleAddPhoto}
            onRemovePhoto={handleRemovePhoto}
          />
        </View>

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
          placeholder="What made today worth keeping?"
          placeholderTextColor={theme.textSecondary}
          multiline
          autoFocus={!existingEntry && photos.length === 0}
          textAlignVertical="top"
        />
      </ScrollView>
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
  photoContainer: {
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.md,
    overflow: "hidden",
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
