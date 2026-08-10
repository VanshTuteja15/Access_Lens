import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { FlatList, Image, Pressable, Text, View } from "react-native";
import { Card } from "../../components/ui/Card";
import { issueCountLabel, relativeTime } from "../../lib/issueMeta";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";
import type { ScanRecord } from "../../lib/history/types";

function HistoryRow({ record, onPress }: { record: ScanRecord; onPress: () => void }) {
  const hasIssues = record.issueCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${record.title}, ${issueCountLabel(record.issueCount)}, ${relativeTime(record.createdAt)}`}
      onPress={onPress}
      className="mb-3"
    >
      <Card>
        <View className="flex-row items-center gap-3">
          {record.imageUri ? (
            <Image
              source={{ uri: record.imageUri }}
              className="h-14 w-14 rounded-lg bg-surface-mint"
              accessibilityLabel=""
            />
          ) : (
            <View className="h-14 w-14 items-center justify-center rounded-lg bg-surface-mint">
              <Ionicons name="image-outline" size={22} color={colors.brandMid} />
            </View>
          )}
          <View className="flex-1">
            <Text className="text-[16px] font-semibold text-ink" numberOfLines={1}>
              {record.title}
            </Text>
            <Text
              className="mt-1 text-[13px]"
              style={{ color: hasIssues ? colors.inkMuted : colors.severityLow }}
            >
              {issueCountLabel(record.issueCount)} · {relativeTime(record.createdAt)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.inkFaint} />
        </View>
      </Card>
    </Pressable>
  );
}

export default function HistoryScreen() {
  const router = useRouter();
  const { records, loading } = useScans();

  return (
    <View className="flex-1 bg-surface-canvas px-5 pt-5">
      {records.length === 0 && !loading ? (
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="time-outline" size={40} color={colors.inkFaint} />
          <Text className="mt-3 text-center text-[15px] text-ink-muted">
            Scans you save will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <HistoryRow
              record={item}
              onPress={() => router.push({ pathname: "/report/[id]", params: { id: item.id } })}
            />
          )}
        />
      )}
    </View>
  );
}
