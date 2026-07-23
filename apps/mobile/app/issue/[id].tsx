import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, Text, View } from "react-native";
import { PrimaryButton } from "../../components/PrimaryButton";
import { SeverityBadge } from "../../components/SeverityBadge";
import { getIssue } from "../../lib/session";

export default function IssueDetailScreen() {
  const router = useRouter();
  const { id, reportId } = useLocalSearchParams<{
    id: string;
    reportId: string;
  }>();
  const data = id && reportId ? getIssue(reportId, id) : null;

  if (!data) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas px-5">
        <Text className="text-brand-dark">Issue not found in this session.</Text>
        <View className="mt-4">
          <PrimaryButton title="Back" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  const { session, issue } = data;
  const siblings = session.report.issues;
  const index = siblings.findIndex((i) => i.id === issue.id);

  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-4">
      <View className="flex-row items-center justify-between">
        <Text className="mr-3 flex-1 text-xl font-semibold text-brand-dark">
          {issue.title}
        </Text>
        <SeverityBadge severity={issue.severity} />
      </View>

      <Image
        source={{ uri: session.localImageUri }}
        accessibilityLabel={
          issue.region
            ? `Source image; issue region near ${Math.round(issue.region.x * 100)}% from left, ${Math.round(issue.region.y * 100)}% from top`
            : "Source image for this issue"
        }
        className="mt-4 h-48 w-full rounded-xl bg-brand-soft"
        resizeMode="contain"
      />

      <Text className="mt-6 text-sm font-semibold uppercase text-brand-muted">
        What’s wrong
      </Text>
      <Text className="mt-1 text-base leading-6 text-brand-dark">
        {issue.explanation}
      </Text>

      <Text className="mt-6 text-sm font-semibold uppercase text-brand-muted">
        What to do
      </Text>
      <Text className="mt-1 text-base leading-6 text-brand-dark">
        {issue.suggestion}
      </Text>

      {issue.measuredContrastRatio != null && (
        <Text className="mt-4 text-sm text-brand-muted">
          Measured contrast: {issue.measuredContrastRatio}:1
        </Text>
      )}

      <View className="mt-8 flex-row gap-3">
        <View className="flex-1">
          <PrimaryButton
            title="Previous"
            variant="secondary"
            disabled={index <= 0}
            onPress={() => {
              const prev = siblings[index - 1];
              if (prev) {
                router.replace({
                  pathname: "/issue/[id]",
                  params: { id: prev.id, reportId: session.report.id },
                });
              }
            }}
          />
        </View>
        <View className="flex-1">
          <PrimaryButton
            title="Next"
            variant="secondary"
            disabled={index >= siblings.length - 1}
            onPress={() => {
              const next = siblings[index + 1];
              if (next) {
                router.replace({
                  pathname: "/issue/[id]",
                  params: { id: next.id, reportId: session.report.id },
                });
              }
            }}
          />
        </View>
      </View>
    </View>
  );
}
