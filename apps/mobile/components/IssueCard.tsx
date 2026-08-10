import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { CATEGORY_META, SEVERITY_LABEL } from "../lib/issueMeta";
import type { Issue } from "../lib/types";
import { colors } from "../lib/theme";
import { Card } from "./ui/Card";

export function CategoryPill({ category }: { category: Issue["category"] }) {
  const meta = CATEGORY_META[category];
  return (
    <View className="self-start rounded-lg bg-flag-bg px-2.5 py-1">
      <Text className="text-[12px] font-semibold text-flag-fg">
        {meta.label}
      </Text>
    </View>
  );
}

/** The mint "Fix" block — a dark chip followed by the concrete remedy. */
export function FixBox({ suggestion }: { suggestion: string }) {
  return (
    <View className="mt-3.5 flex-row items-start gap-2.5 rounded-xl bg-surface-mint p-3">
      <View className="rounded-md bg-brand px-2 py-1">
        <Text className="text-[12px] font-bold text-white">Fix</Text>
      </View>
      <Text className="flex-1 text-[15px] leading-[22px] text-brand-deep">
        {suggestion}
      </Text>
    </View>
  );
}

interface Props {
  issue: Issue;
  onPress?: () => void;
}

export function IssueCard({ issue, onPress }: Props) {
  const meta = CATEGORY_META[issue.category];

  const body = (
    <Card>
      <View className="flex-row items-start justify-between">
        <CategoryPill category={issue.category} />
        <Ionicons
          name={meta.icon}
          size={22}
          color={colors.inkFaint}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>

      <Text className="mt-3 text-[19px] font-bold leading-[26px] text-ink">
        {issue.title}
      </Text>
      <Text className="mt-1.5 text-[15px] leading-[23px] text-ink-muted">
        {issue.explanation}
      </Text>

      <FixBox suggestion={issue.suggestion} />
    </Card>
  );

  if (!onPress) return body;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${meta.label}. ${issue.title}. Severity ${SEVERITY_LABEL[issue.severity]}. Open for details.`}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
    >
      {body}
    </Pressable>
  );
}
