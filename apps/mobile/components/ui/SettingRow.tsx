import { Ionicons } from "@expo/vector-icons";
import { Pressable, Switch, Text, View } from "react-native";
import { colors } from "../../lib/theme";

/** Hairline between rows inside a card, inset to match the label column. */
function Divider() {
  return <View className="ml-4 h-px bg-line" />;
}

interface SwitchRowProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  description?: string;
  last?: boolean;
}

export function SwitchRow({
  label,
  checked,
  onChange,
  description,
  last = false,
}: SwitchRowProps) {
  return (
    <View>
      <View className="flex-row items-center justify-between px-4 py-3.5">
        <View className="mr-3 flex-1">
          <Text className="text-[16px] text-ink">{label}</Text>
          {description && (
            <Text className="mt-0.5 text-[13px] leading-[19px] text-ink-muted">
              {description}
            </Text>
          )}
        </View>
        <Switch
          accessibilityLabel={label}
          value={checked}
          onValueChange={onChange}
          trackColor={{ false: colors.lineStrong, true: colors.brand }}
          thumbColor={colors.card}
          ios_backgroundColor={colors.lineStrong}
        />
      </View>
      {!last && <Divider />}
    </View>
  );
}

interface NavRowProps {
  label: string;
  value?: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  last?: boolean;
}

export function NavRow({
  label,
  value,
  onPress,
  icon = "chevron-forward",
  destructive = false,
  last = false,
}: NavRowProps) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}, ${value}` : label}
        onPress={onPress}
        className="flex-row items-center justify-between px-4 py-3.5"
        style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
      >
        <View className="mr-3 flex-1">
          <Text
            className={`text-[16px] ${destructive ? "font-semibold text-danger" : "text-ink"}`}
          >
            {label}
          </Text>
          {value && (
            <Text className="mt-0.5 text-[14px] font-semibold text-brand-mid">
              {value}
            </Text>
          )}
        </View>
        <Ionicons
          name={icon}
          size={20}
          color={destructive ? colors.danger : colors.inkFaint}
        />
      </Pressable>
      {!last && <Divider />}
    </View>
  );
}

export function ReadOnlyRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View>
      <View className="px-4 py-3.5">
        <Text className="text-[16px] text-ink">{label}</Text>
        <Text className="mt-0.5 text-[14px] text-ink-muted">{value}</Text>
      </View>
      {!last && <Divider />}
    </View>
  );
}
