import { useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import { PrimaryButton } from "../components/PrimaryButton";

export default function PermissionsScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-6">
      <Text className="text-xl font-semibold text-brand-dark">
        Why we need the camera
      </Text>
      <Text className="mt-3 text-base leading-6 text-brand-muted">
        AccessLens uses the camera to capture signs, menus, posters, and screens
        so we can check contrast and readability. Photos are analyzed, then
        discarded on the server.
      </Text>

      {permission?.granted ? (
        <View className="mt-8">
          <PrimaryButton title="Open Scan" onPress={() => router.replace("/scan")} />
        </View>
      ) : (
        <View className="mt-8 gap-3">
          <PrimaryButton
            title="Continue"
            onPress={async () => {
              const result = await requestPermission();
              if (result.granted) router.replace("/scan");
            }}
          />
          <PrimaryButton
            title="Not now"
            variant="secondary"
            onPress={() => router.back()}
          />
        </View>
      )}

      {permission && !permission.granted && !permission.canAskAgain && (
        <Text className="mt-6 text-sm text-severity-high">
          Camera access is blocked. Enable it in system Settings, then return
          here.
        </Text>
      )}
    </View>
  );
}
