import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";
import { copyToClipboard } from "../lib/clipboard";
import { buildReportSummary } from "../lib/reportSummary";
import { useScans } from "../lib/scans";
import { shareText } from "../lib/share";
import { colors } from "../lib/theme";

/** Screen 10 — Share / Export sheet (FR-14). */
export default function ShareScreen() {
  const router = useRouter();
  const { reportId } = useLocalSearchParams<{ reportId: string }>();
  const { find } = useScans();

  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const session = reportId ? find(reportId) : null;
  const report = session?.report ?? null;

  const summary = useMemo(
    () => (report ? buildReportSummary(report) : ""),
    [report],
  );

  function announce(message: string) {
    setStatus(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(null), 4000);
  }

  if (!report) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-canvas px-5">
        <Text className="text-center text-[16px] text-ink">
          That scan couldn’t be found.
        </Text>
        <View className="mt-4 w-full">
          <Button title="Close" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  async function handleShare() {
    setBusy(true);
    try {
      const outcome = await shareText(
        `Design Lens — ${report!.title}`,
        summary,
      );
      if (outcome === "copied") {
        announce("Sharing isn’t supported here — summary copied instead");
      } else if (outcome === "failed") {
        announce("Couldn’t open the share sheet");
      } else if (outcome === "shared") {
        router.back();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    const ok = await copyToClipboard(summary);
    announce(
      ok ? "Summary copied to clipboard" : "Couldn’t access the clipboard",
    );
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="flex-1 bg-surface-canvas"
    >
      <View className="flex-row items-center justify-between bg-surface-header px-3 py-3.5">
        <View className="h-6 w-6" />
        <Text
          accessibilityRole="header"
          className="text-[18px] font-bold text-brand"
        >
          Share Report
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close share sheet"
          onPress={() => router.back()}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="close" size={24} color={colors.brand} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerClassName="px-5 pb-4 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <Text className="mb-2 text-[12px] font-bold uppercase tracking-[1.2px] text-ink-muted">
          Preview
        </Text>
        <View className="rounded-card border border-line bg-surface-card p-4">
          <Text
            accessibilityLabel={`Summary preview. ${summary}`}
            className="text-[13px] leading-[20px] text-ink"
          >
            {summary}
          </Text>
        </View>
      </ScrollView>

      <View className="gap-3 border-t border-line bg-surface-canvas px-5 pb-4 pt-4">
        <Text
          accessibilityLiveRegion="polite"
          className="text-center text-[13px] font-medium text-brand-mid"
        >
          {status ?? " "}
        </Text>
        <Button
          title="Share via system"
          icon="share-social-outline"
          loading={busy}
          onPress={() => void handleShare()}
        />
        <Button
          title="Copy summary text"
          variant="secondary"
          icon="copy-outline"
          onPress={() => void handleCopy()}
        />
      </View>
    </SafeAreaView>
  );
}
