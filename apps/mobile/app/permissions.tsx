import { Ionicons } from "@expo/vector-icons";
import { useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { Linking, Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { colors } from "../lib/theme";

function Point({
  icon,
  title,
  body,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}) {
  return (
    <View className="mb-3 flex-row gap-3">
      <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-full bg-surface-mint">
        <Ionicons
          name={icon}
          size={18}
          color={colors.brand}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold text-ink">{title}</Text>
        <Text className="mt-0.5 text-[14px] leading-[21px] text-ink-muted">
          {body}
        </Text>
      </View>
    </View>
  );
}

/**
 * Screen 02 — Permissions (FR-15).
 *
 * Shown before the system dialog so the request has context. Android only
 * offers the dialog a limited number of times, and once `canAskAgain` is
 * false the only route left is the system settings app.
 */
export default function PermissionsScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const granted = permission?.granted ?? false;
  const blocked =
    permission != null && !permission.granted && !permission.canAskAgain;

  // Granted state auto-advances rather than leaving a dead-end screen.
  useEffect(() => {
    if (granted) router.replace("/");
  }, [granted, router]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      className="flex-1 bg-surface-canvas"
    >
      <View className="flex-row items-center bg-surface-header px-3 py-3.5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons name="arrow-back" size={24} color={colors.brand} />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="ml-2 text-[18px] font-bold text-brand"
        >
          Camera Access
        </Text>
      </View>

      <View className="flex-1 px-5 pt-6">
        <Text className="text-[22px] font-bold leading-[29px] text-ink">
          Design Lens needs your camera to check things around you
        </Text>
        <Text className="mt-2 text-[15px] leading-[22px] text-ink-muted">
          You can skip this and upload screenshots from your gallery instead.
        </Text>

        <View className="mt-6">
          <Point
            icon="scan-outline"
            title="Scan signs, menus and screens"
            body="Point the camera at printed material or a display to check its contrast and text size."
          />
          <Point
            icon="cloud-upload-outline"
            title="Your photo is analysed, then discarded"
            body="The image is sent to the Design Lens server for analysis and is never stored there."
          />
          <Point
            icon="images-outline"
            title="Gallery uploads work either way"
            body="Choosing an existing screenshot doesn't need camera access at all."
          />
        </View>

        {/* Denied-permanently state. Icon plus wording, never colour alone. */}
        {blocked && (
          <Card style={{ borderColor: colors.severityMedium }}>
            <View className="flex-row items-start gap-2.5">
              <Ionicons
                name="warning-outline"
                size={20}
                color={colors.severityMedium}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
              <View className="flex-1">
                <Text
                  className="text-[15px] font-bold"
                  style={{ color: colors.severityMedium }}
                >
                  Camera access is blocked
                </Text>
                <Text className="mt-1 text-[14px] leading-[21px] text-ink-muted">
                  Android won’t show the permission dialog again. Open Settings,
                  find Design Lens, and turn Camera on.
                </Text>
              </View>
            </View>
          </Card>
        )}
      </View>

      <View className="gap-3 px-5 pb-4 pt-2">
        {blocked ? (
          <Button
            title="Open Settings"
            icon="settings-outline"
            onPress={() => void Linking.openSettings()}
          />
        ) : (
          <Button
            title="Continue"
            icon="camera-outline"
            disabled={Platform.OS === "web"}
            onPress={() => void requestPermission()}
          />
        )}
        <Button title="Not now" variant="secondary" onPress={goBack} />
      </View>
    </SafeAreaView>
  );
}
