import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
} from "react-native";
import { colors } from "../../lib/theme";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface Props extends Omit<PressableProps, "children"> {
  title: string;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
}

const CONTAINER: Record<Variant, string> = {
  primary: "bg-brand",
  secondary: "bg-white border-[1.5px] border-brand",
  ghost: "bg-transparent",
  danger: "bg-white border-[1.5px] border-danger/40",
};

const LABEL: Record<Variant, string> = {
  primary: "text-white",
  secondary: "text-brand",
  ghost: "text-brand",
  danger: "text-danger",
};

const ICON_COLOR: Record<Variant, string> = {
  primary: colors.card,
  secondary: colors.brand,
  ghost: colors.brand,
  danger: colors.danger,
};

/**
 * The one button in the app. 52pt tall so it clears the 44pt touch-target
 * minimum with room to spare, since this is an accessibility product.
 */
export function Button({
  title,
  variant = "primary",
  icon,
  loading = false,
  disabled,
  ...rest
}: Props) {
  const isDisabled = Boolean(disabled) || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`w-full min-h-[52px] flex-row items-center justify-center gap-2.5 rounded-xl px-5 ${
        CONTAINER[variant]
      } ${isDisabled ? "opacity-45" : ""}`}
      style={({ pressed }) => ({
        opacity: pressed && !isDisabled ? 0.85 : undefined,
      })}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === "primary" ? colors.card : colors.brand}
        />
      ) : (
        icon && (
          <View>
            <Ionicons name={icon} size={19} color={ICON_COLOR[variant]} />
          </View>
        )
      )}
      <Text className={`text-[16px] font-semibold ${LABEL[variant]}`}>
        {title}
      </Text>
    </Pressable>
  );
}
