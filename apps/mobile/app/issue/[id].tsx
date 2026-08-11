import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SeverityBadge } from "../../components/SeverityBadge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { CategoryPill, FixBox } from "../../components/IssueCard";
import { copyToClipboard } from "../../lib/clipboard";
import { CATEGORY_META } from "../../lib/issueMeta";
import { describeRegion, regionOverlayStyle } from "../../lib/region";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";
import type { Issue, Report } from "../../lib/types";

/** WCAG minimum for normal-size text under the report's chosen standard. */
function requiredRatio(report: Report): number {
  return report.contrastStandard === "AAA" ? 7 : 4.5;
}

/**
 * The measurements behind the issue, stated plainly. These numbers are
 * computed locally from the image — never guessed by a language model — so
 * they're worth showing rather than hiding behind the prose explanation.
 */
function evidenceFor(issue: Issue, report: Report): string | null {
  if (typeof issue.measuredContrastRatio === "number") {
    return `Measured ${issue.measuredContrastRatio}:1 · WCAG ${report.contrastStandard} requires ${requiredRatio(report)}:1 for normal text.`;
  }
  if (typeof issue.relativeTextHeight === "number") {
    return `Text height is about ${Math.round(issue.relativeTextHeight * 100)}% of the image height. This is guidance from the photo, not a true point size.`;
  }
  return null;
}

function SectionHeading({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="mb-1.5 mt-5 text-[12px] font-bold uppercase tracking-[1.2px] text-ink-muted"
    >
      {children}
    </Text>
  );
}

export default function IssueDetailScreen() {
  const router = useRouter();
  const { id, reportId } = useLocalSearchParams<{
    id: string;
    reportId: string;
  }>();
  const { find } = useScans();

  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const session = reportId ? find(reportId) : null;
  const report = session?.report ?? null;
  const index = report ? report.issues.findIndex((i) => i.id === id) : -1;

  if (!report || index === -1) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-canvas px-5">
        <Text className="text-center text-[16px] text-ink">
          That issue couldn’t be found.
        </Text>
        <View className="mt-4 w-full">
          <Button title="Back to Scan" onPress={() => router.replace("/")} />
        </View>
      </SafeAreaView>
    );
  }

  const issue = report.issues[index];
  const meta = CATEGORY_META[issue.category];
  const evidence = evidenceFor(issue, report);
  const localImageUri = session?.localImageUri ?? "";
  const canShowRegion = Boolean(localImageUri && issue.region);

  const previous = index > 0 ? report.issues[index - 1] : null;
  const next =
    index < report.issues.length - 1 ? report.issues[index + 1] : null;

  function goToIssue(target: Issue) {
    setCopyStatus(null);
    router.replace({
      pathname: "/issue/[id]",
      params: { id: target.id, reportId: report!.id },
    });
  }

  async function handleCopy() {
    const ok = await copyToClipboard(issue.suggestion);
    setCopyStatus(
      ok ? "Suggestion copied to clipboard" : "Couldn’t access the clipboard",
    );
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(null), 4000);
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-canvas">
      <View className="flex-row items-center justify-between bg-surface-header px-3 py-3.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to report"
          onPress={() => router.back()}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="arrow-back" size={24} color={colors.brand} />
        </Pressable>
        <Text className="text-[18px] font-bold text-brand">Issue Detail</Text>
        {/* Balances the back arrow so the title stays optically centred. */}
        <View className="h-6 w-6" />
      </View>

      <ScrollView
        contentContainerClassName="px-5 pb-6 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[13px] font-semibold text-ink-muted">
          Issue {index + 1} of {report.issues.length}
        </Text>

        <View className="mt-2 flex-row items-center gap-2">
          <CategoryPill category={issue.category} />
          <SeverityBadge severity={issue.severity} />
        </View>

        <Text
          accessibilityRole="header"
          className="mt-3 text-[24px] font-bold leading-[31px] text-ink"
        >
          {issue.title}
        </Text>

        {canShowRegion && issue.region && (
          <>
            <SectionHeading>Where</SectionHeading>
            <Card flush style={{ overflow: "hidden" }}>
              <View className="relative">
                <Image
                  source={{ uri: localImageUri }}
                  className="h-56 w-full bg-surface-mint"
                  resizeMode="contain"
                  accessibilityLabel={`Scan image with the affected area highlighted. ${describeRegion(issue.region)}`}
                />
                <View
                  pointerEvents="none"
                  className="absolute rounded-md border-[3px]"
                  style={{
                    ...regionOverlayStyle(issue.region),
                    borderColor: colors.flagFg,
                    backgroundColor: `${colors.flagFg}22`,
                  }}
                />
              </View>
              <Text className="px-4 py-3 text-[14px] leading-[20px] text-ink-muted">
                {describeRegion(issue.region)}
              </Text>
            </Card>
          </>
        )}

        {!canShowRegion && issue.region && (
          <>
            <SectionHeading>Where</SectionHeading>
            <Card>
              <Text className="text-[15px] leading-[22px] text-ink-muted">
                {describeRegion(issue.region)}
              </Text>
              <Text className="mt-2 text-[13px] leading-[19px] text-ink-faint">
                Saved scans keep only a small thumbnail, so the highlight can’t
                be drawn accurately here.
              </Text>
            </Card>
          </>
        )}

        <SectionHeading>What’s wrong</SectionHeading>
        <Card>
          <Text className="text-[16px] leading-[24px] text-ink">
            {issue.explanation}
          </Text>
          {evidence && (
            <View className="mt-3 rounded-lg bg-surface-canvas px-3 py-2.5">
              <Text className="text-[14px] leading-[20px] text-ink-muted">
                {evidence}
              </Text>
            </View>
          )}
        </Card>

        <SectionHeading>What to do</SectionHeading>
        <Card>
          <FixBox suggestion={issue.suggestion} />
          <View className="mt-3">
            <Button
              title="Copy suggestion"
              variant="secondary"
              icon="copy-outline"
              onPress={() => void handleCopy()}
            />
          </View>
          {/* Announced to screen readers; the spec requires the copy action be
              confirmed accessibly, not just visually. */}
          <Text
            accessibilityLiveRegion="polite"
            className="mt-2 text-center text-[13px] font-medium text-brand-mid"
          >
            {copyStatus ?? " "}
          </Text>
        </Card>

        <SectionHeading>Reference</SectionHeading>
        <Text className="text-[14px] leading-[20px] text-ink-muted">
          {meta.description} · WCAG {report.wcagReference}. Design Lens gives
          guidance from a single image and is not a full WCAG audit.
        </Text>

        <View className="mt-7 flex-row gap-3">
          <View className="flex-1">
            <Button
              title="Previous"
              variant="secondary"
              icon="chevron-back"
              disabled={!previous}
              onPress={() => previous && goToIssue(previous)}
            />
          </View>
          <View className="flex-1">
            <Button
              title="Next"
              variant="secondary"
              icon="chevron-forward"
              disabled={!next}
              onPress={() => next && goToIssue(next)}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
