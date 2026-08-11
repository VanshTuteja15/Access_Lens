import { Text, View } from "react-native";
import { SEVERITY_LABEL } from "../lib/issueMeta";
import { colors } from "../lib/theme";
import type { Severity } from "../lib/types";

const TEXT_COLOR: Record<Severity, string> = {
  high: colors.severityHigh,
  medium: colors.severityMedium,
  low: colors.severityLow,
};

/**
 * Severity is conveyed by label *and* colour, never colour alone — a
 * red/amber/green dot on its own fails the very guideline this app checks for.
 */
export function SeverityBadge({ severity }: { severity: Severity }) {
  const color = TEXT_COLOR[severity];

  return (
    <View
      accessibilityLabel={`Severity ${SEVERITY_LABEL[severity]}`}
      className="flex-row items-center gap-1.5 self-start rounded-lg px-2.5 py-1"
      style={{ backgroundColor: `${color}1A` }}
    >
      <View
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <Text className="text-[12px] font-semibold" style={{ color }}>
        {SEVERITY_LABEL[severity]} severity
      </Text>
    </View>
  );
}
