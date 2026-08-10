import { Alert, Platform } from "react-native";

interface ConfirmDestructiveOptions {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

/**
 * react-native-web's Alert.alert is a hard no-op (`static alert() {}`), so a
 * plain Alert-based confirmation silently does nothing in the browser. Falls
 * back to the browser's native confirm() on web; uses the real Alert sheet
 * on iOS/Android.
 */
export function confirmDestructive({
  title,
  message,
  confirmLabel,
  onConfirm,
}: ConfirmDestructiveOptions): void {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm },
  ]);
}
