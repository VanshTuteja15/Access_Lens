import { Text, View } from "react-native";

export function ScoreSummary({
  overall,
  contrast,
  readability,
}: {
  overall: number;
  contrast: number;
  readability: number;
}) {
  const verdict =
    overall >= 80
      ? "Looking solid"
      : overall >= 55
        ? "Needs some work"
        : "Needs work on contrast and readability";

  return (
    <View className="rounded-xl border border-brand-border bg-white p-4">
      <Text className="text-3xl font-bold text-brand-dark">{overall}</Text>
      <Text className="mt-1 text-base text-brand-muted">{verdict}</Text>
      <View className="mt-4 flex-row gap-6">
        <View>
          <Text className="text-xs text-brand-muted">Contrast</Text>
          <Text className="text-lg font-semibold text-brand-dark">
            {contrast}
          </Text>
        </View>
        <View>
          <Text className="text-xs text-brand-muted">Readability</Text>
          <Text className="text-lg font-semibold text-brand-dark">
            {readability}
          </Text>
        </View>
      </View>
    </View>
  );
}
