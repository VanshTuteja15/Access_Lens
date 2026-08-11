import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Platform, Text, View } from "react-native";
import { PrimaryButton } from "../../components/PrimaryButton";

export default function ScanScreen() {
  const router = useRouter();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);

  if (Platform.OS === "web") {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas px-5">
        <Text className="mb-4 text-center text-base text-brand-dark">
          Camera scan isn’t available in the browser. Upload a screenshot
          instead.
        </Text>
        <PrimaryButton
          title="Upload screenshot"
          onPress={() => router.push("/upload")}
        />
      </View>
    );
  }

  if (!permission) {
    return <View className="flex-1 bg-brand-canvas" />;
  }

  if (!permission.granted) {
    return (
      <View className="flex-1 justify-center bg-brand-canvas px-5">
        <Text className="mb-4 text-base text-brand-dark">
          AccessLens needs camera access to scan signs, menus, and screens.
        </Text>
        <PrimaryButton
          title="Continue"
          onPress={() => {
            if (permission.canAskAgain) {
              void requestPermission();
            } else {
              router.push("/permissions");
            }
          }}
        />
        <View className="mt-3">
          <PrimaryButton
            title="Upload instead"
            variant="secondary"
            onPress={() => router.push("/upload")}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back">
        <View className="flex-1 justify-between px-5 pb-10 pt-8">
          <Text className="text-center text-sm text-white">
            Fill the frame with the text
          </Text>
          <View className="gap-3">
            <PrimaryButton
              title="Capture photo"
              disabled={busy}
              onPress={async () => {
                if (!cameraRef.current || busy) return;
                setBusy(true);
                try {
                  const photo = await cameraRef.current.takePictureAsync({
                    quality: 0.85,
                  });
                  if (photo?.uri) {
                    router.push({
                      pathname: "/capture-confirm",
                      params: { uri: photo.uri },
                    });
                  }
                } finally {
                  setBusy(false);
                }
              }}
            />
            <PrimaryButton
              title="Upload instead"
              variant="secondary"
              onPress={() => router.push("/upload")}
            />
          </View>
        </View>
      </CameraView>
    </View>
  );
}
