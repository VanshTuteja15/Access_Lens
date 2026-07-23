import { Tabs } from "expo-router";
import { Platform, Text } from "react-native";

function TabLabel({
  label,
  focused,
}: {
  label: string;
  focused: boolean;
}) {
  return (
    <Text
      className={`text-xs ${focused ? "font-semibold text-brand" : "text-brand-muted"}`}
    >
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: "#F5F5F5" },
        headerTintColor: "#0F2A2E",
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: "#B7CBC8",
          minHeight: 56,
          paddingBottom: Platform.OS === "web" ? 8 : 4,
        },
        tabBarActiveTintColor: "#0B6E6E",
        tabBarInactiveTintColor: "#3D5A5E",
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Home" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: "Scan",
          tabBarLabel: ({ focused }) => (
            <TabLabel label="Scan" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarLabel: ({ focused }) => (
            <TabLabel label="More" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
