import { forwardRef } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { colors } from "../../lib/theme";

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
}

export const Field = forwardRef<TextInput, Props>(function Field(
  { label, error, hint, ...rest },
  ref,
) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-[14px] font-semibold text-ink">{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={colors.inkFaint}
        className={`w-full min-h-[52px] rounded-xl border bg-white px-4 text-[16px] text-ink ${
          error ? "border-danger" : "border-line-strong"
        }`}
        {...rest}
      />
      {hint && !error && (
        <Text className="mt-1.5 text-[13px] text-ink-muted">{hint}</Text>
      )}
      {error && (
        <Text className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </Text>
      )}
    </View>
  );
});
