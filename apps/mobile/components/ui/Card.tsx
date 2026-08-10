import type { ReactNode } from "react";
import { Text, View, type ViewProps } from "react-native";
import { cardShadow } from "../../lib/theme";

interface Props extends ViewProps {
  children: ReactNode;
  /** Removes internal padding when the card holds its own rows. */
  flush?: boolean;
}

export function Card({ children, flush = false, style, ...rest }: Props) {
  return (
    <View
      className={`rounded-card border border-line bg-surface-card ${
        flush ? "" : "p-4"
      }`}
      style={[cardShadow, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

/** Small tracked label that introduces a group of cards. */
export function SectionLabel({ title }: { title: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="mb-2.5 mt-7 text-[12px] font-bold uppercase tracking-[1.2px] text-ink-muted"
    >
      {title}
    </Text>
  );
}
