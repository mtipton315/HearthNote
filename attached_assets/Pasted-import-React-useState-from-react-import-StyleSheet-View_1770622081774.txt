import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Switch,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Paths, File } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import * as Haptics from "expo-haptics";

import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { AppCard } from "@/components/AppCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useApp } from "@/contexts/AppContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import {
  FoodStorage,
  WorkoutStorage,
  FastStorage,
  MeasurementStorage,
  CycleStorage,
  MealsStorage,
  MealItemsStorage,
} from "@/lib/storage";

type ExportFormat = "csv" | "json";

interface ExportOption {
  key: string;
  label: string;
  defaultOn: boolean;
}

export default function ExportDataScreen() {
  const { theme } = useTheme();
  const { settings } = useApp();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const [format, setFormat] = useState<ExportFormat>("csv");
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const exportOptions: ExportOption[] = [
    { key: "foodLogs", label: "Food logs", defaultOn: true },
    { key: "workouts", label: "Workouts", defaultOn: true },
    { key: "fasting", label: "Fasting sessions", defaultOn: true },
    { key: "measurements", label: "Measurements", defaultOn: true },
    { key: "meals", label: "Meal templates", defaultOn: true },
    ...(settings.cycleTrackingEnabled
      ? [{ key: "cycle", label: "Cycle data", defaultOn: false }]
      : []),
  ];

  const [selections, setSelections] = useState<Record<string, boolean>>(
    exportOptions.reduce((acc, opt) => {
      acc[opt.key] = opt.defaultOn;
      return acc;
    }, {} as Record<string, boolean>)
  );

  const toggleSelection = (key: string) => {
    setSelections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasSelections = Object.values(selections).some((v) => v);

  const convertToCSV = (data: any[], headers: string[]): string => {
    if (data.length === 0) return "";
    const rows = data.map((item) =>
      headers.map((h) => {
        const val = item[h];
        if (val === null || val === undefined) return "";
        const str = typeof val === "object" ? JSON.stringify(val) : String(val);
        return `"${str.replace(/"/g, '""')}"`;
      }).join(",")
    );
    return [headers.join(","), ...rows].join("\n");
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setExportStatus("Preparing your export...");

    try {
      const exportData: Record<string, any[]> = {};
      let hasData = false;

      if (selections.foodLogs) {
        const logs = await FoodStorage.getFoodLogs();
        if (logs.length > 0) {
          exportData.foodLogs = logs;
          hasData = true;
        }
      }

      if (selections.workouts) {
        const workouts = await WorkoutStorage.getAll();
        if (workouts.length > 0) {
          exportData.workouts = workouts;
          hasData = true;
        }
      }

      if (selections.fasting) {
        const fasts = await FastStorage.getAll();
        if (fasts.length > 0) {
          exportData.fasting = fasts;
          hasData = true;
        }
      }

      if (selections.measurements) {
        const measurements = await MeasurementStorage.getAll();
        if (measurements.length > 0) {
          exportData.measurements = measurements;
          hasData = true;
        }
      }

      if (selections.cycle && settings.cycleTrackingEnabled) {
        const cycles = await CycleStorage.getAll();
        if (cycles.length > 0) {
          exportData.cycle = cycles;
          hasData = true;
        }
      }

      if (selections.meals) {
        const meals = await MealsStorage.getAll();
        if (meals.length > 0) {
          const mealsWithItems = await Promise.all(
            meals.map(async (meal) => {
              const items = await MealItemsStorage.getByMealId(meal.id);
              return { ...meal, items };
            })
          );
          exportData.meals = mealsWithItems;
          hasData = true;
        }
      }

      if (!hasData) {
        setExportStatus(null);
        Alert.alert("Nothing to export", "You haven't logged any data yet.");
        setExporting(false);
        return;
      }

      const timestamp = new Date().toISOString().split("T")[0];
      let fileContent: string;
      let fileName: string;

      if (format === "json") {
        fileContent = JSON.stringify(exportData, null, 2);
        fileName = `macromuse-export-${timestamp}.json`;
      } else {
        const csvSections: string[] = [];
        
        if (exportData.foodLogs) {
          csvSections.push("=== FOOD LOGS ===");
          csvSections.push(convertToCSV(exportData.foodLogs, [
            "id", "date", "mealType", "name", "servings", "servingLabel",
            "calories", "protein", "carbs", "fat", "createdAt"
          ]));
        }

        if (exportData.workouts) {
          csvSections.push("\n=== WORKOUTS ===");
          csvSections.push(convertToCSV(exportData.workouts, [
            "id", "date", "exerciseName", "category", "duration", "intensity",
            "metUsed", "caloriesBurned", "notes", "createdAt"
          ]));
        }

        if (exportData.fasting) {
          csvSections.push("\n=== FASTING SESSIONS ===");
          csvSections.push(convertToCSV(exportData.fasting, [
            "id", "startTime", "endTime", "targetDurationHours", "mode", "isActive", "createdAt"
          ]));
        }

        if (exportData.measurements) {
          csvSections.push("\n=== MEASUREMENTS ===");
          csvSections.push(convertToCSV(exportData.measurements, [
            "id", "date", "type", "value", "unit", "createdAt"
          ]));
        }

        if (exportData.cycle) {
          csvSections.push("\n=== CYCLE DATA ===");
          csvSections.push(convertToCSV(exportData.cycle, [
            "id", "date", "type", "notes", "createdAt"
          ]));
        }

        if (exportData.meals) {
          csvSections.push("\n=== MEAL TEMPLATES ===");
          const flatMeals = exportData.meals.map((m: any) => ({
            id: m.id,
            name: m.name,
            notes: m.notes || "",
            defaultServings: m.defaultServings,
            itemCount: m.items?.length || 0,
            items: m.items?.map((i: any) => i.foodNameSnapshot).join("; ") || "",
            createdAt: m.createdAt,
            updatedAt: m.updatedAt,
          }));
          csvSections.push(convertToCSV(flatMeals, [
            "id", "name", "notes", "defaultServings", "itemCount", "items", "createdAt", "updatedAt"
          ]));
        }

        fileContent = csvSections.join("\n");
        fileName = `macromuse-export-${timestamp}.csv`;
      }

      const exportFile = new File(Paths.cache, fileName);
      await exportFile.write(fileContent);
      const filePath = exportFile.uri;

      setExportStatus(null);

      if (await isAvailableAsync()) {
        await shareAsync(filePath, {
          mimeType: format === "json" ? "application/json" : "text/csv",
          dialogTitle: "Export your data",
          UTI: format === "json" ? "public.json" : "public.comma-separated-values-text",
        });
      }

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setExportStatus("Export created");
      setTimeout(() => setExportStatus(null), 3000);
    } catch (error) {
      console.error("Export error:", error);
      setExportStatus(null);
      Alert.alert("Export failed", "Something went wrong. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + Spacing.lg,
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
      >
        <AppText type="titleLarge" style={styles.title}>
          Export your data
        </AppText>

        <AppText type="body" color="secondary" style={styles.description}>
          This creates a file containing your logged data. Nothing is uploaded or shared unless you choose to share it.
        </AppText>

        <AppCard style={styles.card}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Include
          </AppText>
          {exportOptions.map((option) => (
            <View
              key={option.key}
              style={[styles.optionRow, { borderBottomColor: theme.divider }]}
            >
              <AppText type="bodyMedium">{option.label}</AppText>
              <Switch
                value={selections[option.key]}
                onValueChange={() => toggleSelection(option.key)}
                trackColor={{ false: theme.divider, true: theme.primary + "60" }}
                thumbColor={selections[option.key] ? theme.primary : theme.card}
              />
            </View>
          ))}
        </AppCard>

        <AppCard style={styles.card}>
          <AppText type="sectionTitle" style={styles.sectionTitle}>
            Format
          </AppText>
          <SegmentedControl
            options={[
              { value: "csv", label: "CSV" },
              { value: "json", label: "JSON" },
            ]}
            value={format}
            onChange={(v) => setFormat(v as ExportFormat)}
          />
        </AppCard>

        <AppButton
          onPress={handleExport}
          disabled={!hasSelections || exporting}
          style={styles.exportButton}
        >
          {exporting ? "Preparing..." : "Create export file"}
        </AppButton>

        {exportStatus ? (
          <View style={[styles.statusBadge, { backgroundColor: theme.primary + "15" }]}>
            <AppText type="bodyMedium" style={{ color: theme.primary }}>
              {exportStatus}
            </AppText>
          </View>
        ) : null}

        <AppText type="caption" color="secondary" style={styles.footerText}>
          Your data stays on your device unless you choose to share it.
        </AppText>
      </KeyboardAwareScrollViewCompat>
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
    paddingHorizontal: Spacing.screenPadding,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  description: {
    marginBottom: Spacing.xl,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  optionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  exportButton: {
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statusBadge: {
    alignSelf: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.lg,
  },
  footerText: {
    textAlign: "center",
  },
});
