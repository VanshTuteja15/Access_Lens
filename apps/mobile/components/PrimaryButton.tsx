import { Pressable, Text, type PressableProps } from "react-native";

type Variant = "primary" | "secondary";

interface Props extends PressableProps {
  title: string;
  variant?: Variant;
}

export function PrimaryButton({
  title,
  variant = "primary",
  disabled,
  ...rest
}: Props) {
  const isPrimary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      className={`min-h-[48px] items-center justify-center rounded-xl px-5 ${
        isPrimary ? "bg-brand" : "border-[1.5px] border-brand-border bg-white"
      } ${disabled ? "opacity-50" : ""}`}
      {...rest}
    >
      <Text
        className={`text-base font-semibold ${
          isPrimary ? "text-white" : "text-brand-dark"
        }`}
      >
        {title}
      </Text>
    </Pressable>
  );
}
