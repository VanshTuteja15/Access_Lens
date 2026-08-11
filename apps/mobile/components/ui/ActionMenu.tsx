import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../lib/theme";

export interface MenuAction {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

interface Props {
  visible: boolean;
  title: string;
  actions: MenuAction[];
  onClose: () => void;
}

/**
 * Bottom-sheet action menu.
 *
 * Built on RN's Modal rather than Alert.alert because react-native-web stubs
 * Alert out entirely (`static alert() {}`), so an Alert-based menu would be
 * invisible in the browser. This renders identically everywhere.
 */
export function ActionMenu({ visible, title, actions, onClose }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      accessibilityViewIsModal
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss menu"
        onPress={onClose}
        className="flex-1 justify-end bg-black/40"
      >
        {/* Stops taps inside the sheet from closing it. */}
        <Pressable onPress={() => {}} className="rounded-t-3xl bg-surface-card">
          <SafeAreaView edges={["bottom"]}>
            <View className="items-center pb-1 pt-3">
              <View className="h-1 w-10 rounded-full bg-line-strong" />
            </View>

            <Text
              accessibilityRole="header"
              className="px-5 pb-1 pt-2 text-[13px] font-bold uppercase tracking-[1.1px] text-ink-muted"
            >
              {title}
            </Text>

            {actions.map((action) => (
              <Pressable
                key={action.label}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                onPress={() => {
                  onClose();
                  action.onPress();
                }}
                className="min-h-[56px] flex-row items-center gap-3.5 px-5"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? colors.canvas : undefined,
                })}
              >
                <Ionicons
                  name={action.icon}
                  size={21}
                  color={action.destructive ? colors.danger : colors.brand}
                />
                <Text
                  className={`text-[16px] font-medium ${
                    action.destructive ? "text-danger" : "text-ink"
                  }`}
                >
                  {action.label}
                </Text>
              </Pressable>
            ))}

            <View className="mt-1 border-t border-line">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                onPress={onClose}
                className="min-h-[56px] items-center justify-center"
                style={({ pressed }) => ({
                  backgroundColor: pressed ? colors.canvas : undefined,
                })}
              >
                <Text className="text-[16px] font-semibold text-ink-muted">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
