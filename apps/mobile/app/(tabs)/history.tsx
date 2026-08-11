import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionMenu } from "../../components/ui/ActionMenu";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { confirmDestructive } from "../../lib/confirm";
import type { ScanRecord } from "../../lib/history/types";
import { issueCountLabel, relativeTime } from "../../lib/issueMeta";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";

function Checkbox({ checked }: { checked: boolean }) {
  return (
    <View
      className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
        checked ? "border-brand bg-brand" : "border-line-strong"
      }`}
    >
      {checked && <Ionicons name="checkmark" size={15} color={colors.card} />}
    </View>
  );
}

interface RowProps {
  record: ScanRecord;
  selecting: boolean;
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function HistoryRow({
  record,
  selecting,
  selected,
  onPress,
  onLongPress,
}: RowProps) {
  const hasIssues = record.issueCount > 0;
  const summary = `${issueCountLabel(record.issueCount)}, ${relativeTime(record.createdAt)}`;

  return (
    <Pressable
      // In selection mode each row behaves as a checkbox, so it must announce
      // itself as one rather than as a button that opens the report.
      accessibilityRole={selecting ? "checkbox" : "button"}
      accessibilityState={selecting ? { checked: selected } : undefined}
      accessibilityLabel={`${record.title}, ${summary}`}
      accessibilityHint={
        selecting ? undefined : "Opens the report. Long press to select."
      }
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      className="mb-3"
    >
      <Card
        style={
          selected
            ? { borderColor: colors.brand, backgroundColor: colors.mint }
            : undefined
        }
      >
        <View className="flex-row items-center gap-3">
          {selecting && <Checkbox checked={selected} />}

          {record.imageUri ? (
            <Image
              source={{ uri: record.imageUri }}
              className="h-14 w-14 rounded-lg bg-surface-mint"
              accessibilityLabel=""
            />
          ) : (
            <View className="h-14 w-14 items-center justify-center rounded-lg bg-surface-mint">
              <Ionicons
                name="image-outline"
                size={22}
                color={colors.brandMid}
              />
            </View>
          )}

          <View className="flex-1">
            <Text
              className="text-[16px] font-semibold text-ink"
              numberOfLines={1}
            >
              {record.title}
            </Text>
            <Text
              className="mt-1 text-[13px]"
              style={{
                color: hasIssues ? colors.inkMuted : colors.severityLow,
              }}
            >
              {issueCountLabel(record.issueCount)} ·{" "}
              {relativeTime(record.createdAt)}
            </Text>
          </View>

          {!selecting && (
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.inkFaint}
            />
          )}
        </View>
      </Card>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const router = useRouter();
  const { records, loading, removeMany, clearAll } = useScans();

  const [menuOpen, setMenuOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const isEmpty = records.length === 0;
  const allSelected = !isEmpty && selected.size === records.length;

  const exitSelection = useCallback(() => {
    setSelecting(false);
    setSelected(new Set());
  }, []);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const startSelection = useCallback((id?: string) => {
    setSelecting(true);
    setSelected(id ? new Set([id]) : new Set());
  }, []);

  function toggleSelectAll() {
    setSelected(allSelected ? new Set() : new Set(records.map((r) => r.id)));
  }

  function confirmDeleteSelected() {
    const count = selected.size;
    if (count === 0) return;
    confirmDestructive({
      title: `Delete ${count} ${count === 1 ? "scan" : "scans"}?`,
      message: "This can’t be undone.",
      confirmLabel: "Delete",
      onConfirm: () => {
        void (async () => {
          await removeMany([...selected]);
          exitSelection();
        })();
      },
    });
  }

  function confirmDeleteAll() {
    confirmDestructive({
      title: "Delete all scans?",
      message: `All ${records.length} saved scans will be removed. This can’t be undone.`,
      confirmLabel: "Delete All",
      onConfirm: () => {
        void (async () => {
          await clearAll();
          exitSelection();
        })();
      },
    });
  }

  const menuActions = useMemo(
    () => [
      {
        label: "New scan",
        icon: "camera-outline" as const,
        onPress: () => router.navigate("/"),
      },
      ...(isEmpty
        ? []
        : [
            {
              label: "Select scans",
              icon: "checkmark-circle-outline" as const,
              onPress: () => startSelection(),
            },
            {
              label: "Delete all scans",
              icon: "trash-outline" as const,
              destructive: true,
              onPress: confirmDeleteAll,
            },
          ]),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isEmpty, records.length, router, startSelection],
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-canvas">
      <View className="flex-row items-center justify-between bg-surface-header px-3 py-3.5">
        {selecting ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel selection"
              onPress={exitSelection}
              hitSlop={8}
              className="p-1"
            >
              <Ionicons name="close" size={24} color={colors.brand} />
            </Pressable>
            <Text
              accessibilityLiveRegion="polite"
              className="text-[17px] font-bold text-brand"
            >
              {selected.size} selected
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={allSelected ? "Deselect all" : "Select all"}
              onPress={toggleSelectAll}
              hitSlop={8}
              className="p-1"
            >
              <Text className="text-[15px] font-semibold text-brand">
                {allSelected ? "None" : "All"}
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text
              accessibilityRole="header"
              className="pl-2 text-[20px] font-bold text-brand"
            >
              History
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="History options"
              accessibilityHint="Add a scan, select scans, or delete all"
              onPress={() => setMenuOpen(true)}
              hitSlop={8}
              className="p-1"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={20}
                color={colors.brand}
              />
            </Pressable>
          </>
        )}
      </View>

      <ActionMenu
        visible={menuOpen}
        title="History options"
        onClose={() => setMenuOpen(false)}
        actions={menuActions}
      />

      <View className="flex-1 px-5 pt-5">
        {isEmpty && !loading ? (
          <View className="flex-1 items-center justify-center px-8">
            <Ionicons name="time-outline" size={40} color={colors.inkFaint} />
            <Text className="mt-3 text-center text-[15px] text-ink-muted">
              Scans you save will appear here.
            </Text>
            <View className="mt-6 w-full max-w-xs">
              <Button
                title="Start a scan"
                icon="camera-outline"
                onPress={() => router.navigate("/")}
              />
            </View>
          </View>
        ) : (
          <FlatList
            data={records}
            keyExtractor={(item) => item.id}
            // Selection lives outside `records`, so FlatList needs a nudge.
            extraData={selecting ? selected : null}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item }) => (
              <HistoryRow
                record={item}
                selecting={selecting}
                selected={selected.has(item.id)}
                onPress={() =>
                  selecting
                    ? toggle(item.id)
                    : router.push({
                        pathname: "/report/[id]",
                        params: { id: item.id },
                      })
                }
                onLongPress={() => !selecting && startSelection(item.id)}
              />
            )}
          />
        )}
      </View>

      {selecting && (
        <View className="border-t border-line bg-surface-canvas px-5 pb-4 pt-3">
          <Button
            title={
              selected.size === 0
                ? "Select scans to delete"
                : `Delete ${selected.size} ${selected.size === 1 ? "scan" : "scans"}`
            }
            variant="danger"
            icon="trash-outline"
            disabled={selected.size === 0}
            onPress={confirmDeleteSelected}
          />
        </View>
      )}
    </SafeAreaView>
  );
}
