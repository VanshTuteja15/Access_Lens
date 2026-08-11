import { Text, View } from "react-native";
import type { Severity } from "../lib/types";

const LABELS: Record<Severity, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

const COLORS: Record<Severity, string> = {
  high: "bg-severity-high/15 text-severity-high",
  medium: "bg-severity-medium/15 text-severity-medium",
  low: "bg-severity-low/15 text-severity-low",
};

const DOT: Record<Severity, string> = {
  high: "bg-severity-high",
  medium: "bg-severity-medium",
  low: "bg-severity-low",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <View
      className={`flex-row items-center gap-2 rounded-lg px-2.5 py-1 ${COLORS[severity].split(" ")[0]}`}
      accessibilityLabel={`Severity ${LABELS[severity]}`}
    >
      <View className={`h-2 w-2 rounded-full ${DOT[severity]}`} />
      <Text
        className={`text-xs font-semibold ${
          severity === "high"
            ? "text-severity-high"
            : severity === "medium"
              ? "text-severity-medium"
              : "text-severity-low"
        }`}
      >
        {LABELS[severity]}
      </Text>
    </View>
  );
}
