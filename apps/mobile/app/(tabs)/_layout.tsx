import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, Pressable, Text, View } from "react-native";
import { confirmDestructive } from "../../lib/confirm";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";

function HistoryHeaderRight() {
  const { records, clearAll } = useScans();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Clear all history"
      disabled={records.length === 0}
      onPress={() =>
        confirmDestructive({
          title: "Clear History",
          message: "Delete every saved scan? This can’t be undone.",
          confirmLabel: "Clear All",
          onConfirm: () => void clearAll(),
        })
      }
      hitSlop={8}
      className="mr-4"
    >
      <Ionicons
        name="ellipsis-vertical"
        size={20}
        color={records.length === 0 ? colors.lineStrong : colors.brand}
      />
    </Pressable>
  );
}

function SettingsHeaderRight() {
  return (
    <View className="mr-4">
      <Ionicons name="person-circle-outline" size={26} color={colors.brand} />
    </View>
  );
}

type IconName = keyof typeof Ionicons.glyphMap;

const TAB_ICON: Record<string, { active: IconName; inactive: IconName; label: string }> = {
  index: { active: "scan", inactive: "scan-outline", label: "Scan" },
  history: { active: "time", inactive: "time-outline", label: "History" },
  settings: { active: "settings", inactive: "settings-outline", label: "Settings" },
};

function TabButton({
  name,
  focused,
  onPress,
}: {
  name: string;
  focused: boolean;
  onPress: () => void;
}) {
  const meta = TAB_ICON[name];
  if (!meta) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={meta.label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      className="flex-1 items-center justify-center py-2"
    >
      <View
        className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 ${
          focused ? "bg-brand-soft" : ""
        }`}
      >
        <Ionicons
          name={focused ? meta.active : meta.inactive}
          size={20}
          color={focused ? colors.card : colors.inkOnDark}
        />
        <Text
          className={`text-xs ${focused ? "font-semibold text-white" : "text-ink-onDark"}`}
        >
          {meta.label}
        </Text>
      </View>
    </Pressable>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={({ state, navigation }) => (
        <View
          className="flex-row bg-surface-bar px-3"
          style={{
            paddingBottom: Platform.OS === "web" ? 10 : 22,
            paddingTop: 8,
          }}
        >
          {state.routes.map((route, index) => (
            <TabButton
              key={route.key}
              name={route.name}
              focused={state.index === index}
              onPress={() => {
                const isFocused = state.index === index;
                const event = navigation.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!isFocused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
            />
          ))}
        </View>
      )}
      screenOptions={{
        headerStyle: { backgroundColor: colors.header },
        headerTintColor: colors.brand,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
      }}
    >
      <Tabs.Screen name="index" options={{ headerShown: false }} />
      <Tabs.Screen
        name="history"
        options={{ title: "History", headerRight: () => <HistoryHeaderRight /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: "Settings", headerRight: () => <SettingsHeaderRight /> }}
      />
    </Tabs>
  );
}
