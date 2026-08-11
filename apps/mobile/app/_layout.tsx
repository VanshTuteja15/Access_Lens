import "react-native-gesture-handler";
import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Appearance,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { AuthProvider, useAuth } from "../lib/auth";
import { ScansProvider } from "../lib/scans";
import { SettingsProvider } from "../lib/settings";
import { colors } from "../lib/theme";

// NativeWind / RN web: avoid "dark mode is type media" crash
if (Platform.OS === "web") {
  const sheet = StyleSheet as unknown as {
    setFlag?: (key: string, value: string) => void;
  };
  sheet.setFlag?.("darkMode", "class");
  Appearance.setColorScheme?.("light");
}

const screenOptions = {
  headerStyle: { backgroundColor: colors.header },
  headerTintColor: colors.brand,
  headerTitleStyle: { fontWeight: "700" as const },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.canvas },
};

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-canvas">
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="capture-confirm"
          options={{ title: "Confirm photo" }}
        />
        <Stack.Screen
          name="analyzing"
          options={{
            title: "Analyzing",
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
        <Stack.Screen name="report/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="issue/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="permissions" options={{ headerShown: false }} />
        <Stack.Screen
          name="share"
          options={{ headerShown: false, presentation: "modal" }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ScansProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </ScansProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
