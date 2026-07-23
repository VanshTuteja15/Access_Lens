import "react-native-gesture-handler";
import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Appearance, Platform, StyleSheet } from "react-native";

// NativeWind / RN web: avoid "dark mode is type media" crash
if (Platform.OS === "web") {
  const sheet = StyleSheet as unknown as {
    setFlag?: (key: string, value: string) => void;
  };
  sheet.setFlag?.("darkMode", "class");
  Appearance.setColorScheme?.("light");
}

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#F5F5F5" },
          headerTintColor: "#0F2A2E",
          headerTitleStyle: { fontWeight: "600" },
          contentStyle: { backgroundColor: "#F5F5F5" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="permissions" options={{ title: "Permissions" }} />
        <Stack.Screen name="upload" options={{ title: "Upload" }} />
        <Stack.Screen
          name="capture-confirm"
          options={{ title: "Confirm photo" }}
        />
        <Stack.Screen
          name="analyzing"
          options={{ title: "Analyzing", headerBackVisible: false }}
        />
        <Stack.Screen name="report/[id]" options={{ title: "Report" }} />
        <Stack.Screen name="issue/[id]" options={{ title: "Issue" }} />
      </Stack>
    </>
  );
}
