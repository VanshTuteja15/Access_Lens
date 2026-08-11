import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { PrimaryButton } from "../../components/PrimaryButton";
import { ScoreSummary } from "../../components/ScoreSummary";
import { SeverityBadge } from "../../components/SeverityBadge";
import { getReportById } from "../../lib/session";

export default function ReportScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = id ? getReportById(id) : null;

  if (!session) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas px-5">
        <Text className="text-center text-brand-dark">
          Report not in this session. Run a new scan.
        </Text>
        <View className="mt-4">
          <PrimaryButton title="Home" onPress={() => router.replace("/")} />
        </View>
      </View>
    );
  }

  const { report, localImageUri } = session;

  return (
    <ScrollView className="flex-1 bg-brand-canvas" contentContainerClassName="px-5 pb-10 pt-4">
      <View className="flex-row items-center gap-3">
        <Image
          source={{ uri: localImageUri }}
          accessibilityLabel="Scan source image"
          className="h-16 w-16 rounded-lg bg-brand-soft"
        />
        <View className="flex-1">
          <Text className="text-sm text-brand-muted">
            {new Date(report.createdAt).toLocaleString()}
          </Text>
          <Text className="text-sm capitalize text-brand-dark">
            {report.source}
          </Text>
        </View>
      </View>

      <View className="mt-4">
        <ScoreSummary
          overall={report.scores.overall}
          contrast={report.scores.contrast}
          readability={report.scores.readability}
        />
      </View>

      {report.partial && (
        <View className="mt-4 rounded-xl border border-severity-medium/40 bg-white p-3">
          <Text className="text-sm font-semibold text-severity-medium">
            Partial report
          </Text>
          <Text className="mt-1 text-sm text-brand-muted">
            {report.partialReason ??
              "Suggestions unavailable — measured issues are shown. Retry if needed."}
          </Text>
        </View>
      )}

      <Text className="mb-2 mt-6 text-lg font-semibold text-brand-dark">
        Issues
      </Text>

      {report.issues.length === 0 ? (
        <Text className="text-base text-brand-muted">
          No major issues detected. Results are guidance, not a full WCAG audit.
        </Text>
      ) : (
        report.issues.map((issue) => (
          <Pressable
            key={issue.id}
            accessibilityRole="button"
            accessibilityLabel={`${issue.title}, severity ${issue.severity}`}
            className="mb-2 flex-row items-center justify-between rounded-xl border border-brand-border bg-white px-4 py-3"
            onPress={() =>
              router.push({
                pathname: "/issue/[id]",
                params: { id: issue.id, reportId: report.id },
              })
            }
          >
            <View className="mr-3 flex-1">
              <Text className="text-base font-medium text-brand-dark">
                {issue.title}
              </Text>
              <View className="mt-2">
                <SeverityBadge severity={issue.severity} />
              </View>
            </View>
            <Text className="text-brand-muted">›</Text>
          </Pressable>
        ))
      )}

      <View className="mt-6">
        <PrimaryButton
          title="Scan again"
          onPress={() => router.replace("/")}
        />
      </View>
    </ScrollView>
  );
}
