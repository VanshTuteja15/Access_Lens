import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionMenu } from "../../components/ui/ActionMenu";
import { Button } from "../../components/ui/Button";
import { Card, SectionLabel } from "../../components/ui/Card";
import { IssueCard } from "../../components/IssueCard";
import { confirmDestructive } from "../../lib/confirm";
import { formatScanTimestamp, issueCountLabel } from "../../lib/issueMeta";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";

export default function ReportScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { find, save, remove, isSaved } = useScans();
  const [menuOpen, setMenuOpen] = useState(false);
  const session = id ? find(id) : null;

  if (!session) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-canvas px-5">
        <Text className="text-center text-[16px] text-ink">
          That scan couldn’t be found.
        </Text>
        <View className="mt-4">
          <Button title="Back to Scan" onPress={() => router.replace("/")} />
        </View>
      </SafeAreaView>
    );
  }

  const { report, localImageUri } = session;
  const saved = isSaved(report.id);
  const hasIssues = report.issues.length > 0;

  function confirmDelete() {
    confirmDestructive({
      title: "Delete Scan",
      message: "Remove this scan from History?",
      confirmLabel: "Delete",
      onConfirm: () => {
        void (async () => {
          await remove(report.id);
          router.back();
        })();
      },
    });
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-canvas">
      <View className="flex-row items-center justify-between bg-surface-header px-3 py-3.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="arrow-back" size={24} color={colors.brand} />
        </Pressable>
        <Text className="text-[18px] font-bold text-brand">Scan Report</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Scan options"
          accessibilityHint="Share or delete this scan"
          onPress={() => setMenuOpen(true)}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="ellipsis-vertical" size={20} color={colors.brand} />
        </Pressable>
      </View>

      <ActionMenu
        visible={menuOpen}
        title="Scan options"
        onClose={() => setMenuOpen(false)}
        actions={[
          {
            label: "Share report",
            icon: "share-social-outline",
            onPress: () =>
              router.push({
                pathname: "/share",
                params: { reportId: report.id },
              }),
          },
          {
            label: "Delete scan",
            icon: "trash-outline",
            destructive: true,
            onPress: confirmDelete,
          },
        ]}
      />

      <ScrollView
        contentContainerClassName="px-5 pb-4 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View className="flex-row items-center gap-3">
            {/* Full capture while the scan is live; the Report's thumbnail
                once it's been reloaded from History. */}
            {localImageUri || report.thumbnail ? (
              <Image
                source={{ uri: localImageUri || report.thumbnail }}
                accessibilityLabel=""
                className="h-16 w-16 rounded-lg bg-surface-mint"
              />
            ) : (
              <View className="h-16 w-16 items-center justify-center rounded-lg bg-surface-mint">
                <Ionicons
                  name="image-outline"
                  size={24}
                  color={colors.brandMid}
                />
              </View>
            )}
            <View className="flex-1">
              <Text
                className="text-[18px] font-bold text-ink"
                numberOfLines={2}
              >
                {report.title}
              </Text>
              <Text className="mt-0.5 text-[13px] text-ink-muted">
                {formatScanTimestamp(report.createdAt)}
              </Text>
              <View
                className={`mt-2 flex-row items-center gap-1.5 self-start rounded-full px-3 py-1 ${
                  hasIssues ? "bg-flag-bg" : "bg-surface-mint"
                }`}
              >
                {hasIssues && (
                  <Ionicons
                    name="alert-circle"
                    size={14}
                    color={colors.flagFg}
                  />
                )}
                <Text
                  className="text-[13px] font-semibold"
                  style={{
                    color: hasIssues ? colors.flagFg : colors.severityLow,
                  }}
                >
                  {issueCountLabel(report.issues.length)}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {report.demo && (
          <View
            accessibilityRole="alert"
            className="mt-4 flex-row items-start gap-2.5 rounded-xl border border-flag-fg/30 bg-flag-bg p-3.5"
          >
            <Ionicons
              name="flask-outline"
              size={18}
              color={colors.flagFg}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <View className="flex-1">
              <Text className="text-[14px] font-bold text-flag-fg">
                Demo data
              </Text>
              <Text className="mt-1 text-[14px] leading-[20px] text-ink-muted">
                {report.partialReason ??
                  "These findings come from built-in sample data, not from your image."}
              </Text>
            </View>
          </View>
        )}

        {report.partial && !report.demo && (
          <View
            accessibilityRole="alert"
            className="mt-4 rounded-xl border border-severity-medium/40 bg-surface-card p-3"
          >
            <Text className="text-[14px] font-semibold text-severity-medium">
              Partial report
            </Text>
            <Text className="mt-1 text-[14px] text-ink-muted">
              {report.partialReason ??
                "Suggestions unavailable — measured issues are shown. Retry if needed."}
            </Text>
          </View>
        )}

        <SectionLabel title="Detailed Findings" />

        {report.issues.length === 0 ? (
          <Text className="text-[15px] text-ink-muted">
            No major issues detected. Results are guidance, not a full WCAG
            audit.
          </Text>
        ) : (
          <View className="gap-3">
            {report.issues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onPress={() =>
                  router.push({
                    pathname: "/issue/[id]",
                    params: { id: issue.id, reportId: report.id },
                  })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View className="gap-3 border-t border-line bg-surface-canvas px-5 pb-6 pt-4">
        <Button
          title={saved ? "Saved to History" : "Save to History"}
          icon={saved ? "checkmark" : "save-outline"}
          disabled={saved}
          onPress={() => void save(report, localImageUri || null)}
        />
        <Button
          title="Scan Something Else"
          variant="secondary"
          icon="camera-outline"
          onPress={() => router.replace("/")}
        />
      </View>
    </SafeAreaView>
  );
}
