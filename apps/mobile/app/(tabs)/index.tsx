import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../components/ui/Button";
import { Card, SectionLabel } from "../../components/ui/Card";
import { issueCountLabel } from "../../lib/issueMeta";
import { useScans } from "../../lib/scans";
import { colors } from "../../lib/theme";

function ViewfinderCorner({
  position,
}: {
  position: "tl" | "tr" | "bl" | "br";
}) {
  const base = "absolute h-6 w-6 border-brand-tint";
  const styles: Record<typeof position, string> = {
    tl: "left-4 top-4 border-l-[3px] border-t-[3px] rounded-tl-md",
    tr: "right-4 top-4 border-r-[3px] border-t-[3px] rounded-tr-md",
    bl: "left-4 bottom-4 border-l-[3px] border-b-[3px] rounded-bl-md",
    br: "right-4 bottom-4 border-r-[3px] border-b-[3px] rounded-br-md",
  };
  return <View className={`${base} ${styles[position]}`} />;
}

export default function ScanScreen() {
  const router = useRouter();
  const { records } = useScans();
  const cameraRef = useRef<CameraView>(null);
  // Requesting happens on the Permissions screen; this only reads the state.
  const [permission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const canUseCamera = Platform.OS !== "web";
  const lastScan = records[0];

  async function takePhoto() {
    if (busy) return;
    if (!canUseCamera) {
      await pickFromGallery();
      return;
    }
    if (!permission?.granted) {
      // Explain why before the system dialog, and give the user somewhere to
      // go if Android has stopped offering it.
      router.push("/permissions");
      return;
    }
    setBusy(true);
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.85,
      });
      if (photo?.uri) {
        router.push({
          pathname: "/capture-confirm",
          params: { uri: photo.uri, source: "camera" },
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function pickFromGallery() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      router.push({
        pathname: "/capture-confirm",
        params: { uri: result.assets[0].uri, source: "upload" },
      });
    }
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface-canvas">
      <ScrollView
        contentContainerClassName="px-5 pb-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="mt-3 flex-row items-center gap-2">
          <Ionicons name="eye-outline" size={26} color={colors.brand} />
          <Text className="text-[26px] font-bold text-brand">Design Lens</Text>
        </View>

        <View className="mt-5">
          {canUseCamera ? (
            <View className="h-72 w-full overflow-hidden rounded-2xl bg-brand-deep">
              {permission?.granted ? (
                <CameraView ref={cameraRef} style={{ flex: 1 }} facing="back" />
              ) : (
                <Pressable
                  className="flex-1 items-center justify-center"
                  accessibilityRole="button"
                  accessibilityLabel="Enable camera access"
                  onPress={() => router.push("/permissions")}
                >
                  <Ionicons
                    name="camera-outline"
                    size={40}
                    color={colors.brandTint}
                  />
                  <Text className="mt-2 text-[13px] text-ink-onDark">
                    Tap to enable the camera
                  </Text>
                </Pressable>
              )}
              <ViewfinderCorner position="tl" />
              <ViewfinderCorner position="tr" />
              <ViewfinderCorner position="bl" />
              <ViewfinderCorner position="br" />
              <View className="absolute inset-x-6 bottom-5 rounded-full bg-brand-deep/80 px-4 py-2.5">
                <Text className="text-center text-[13px] text-ink-onDark">
                  Frame the text or design you want checked
                </Text>
              </View>
            </View>
          ) : (
            <View className="h-72 w-full items-center justify-center rounded-2xl bg-brand-deep px-6">
              <Ionicons
                name="image-outline"
                size={36}
                color={colors.brandTint}
              />
              <Text className="mt-3 text-center text-[14px] text-ink-onDark">
                Camera capture isn’t available in the browser — choose a
                screenshot from your files instead.
              </Text>
            </View>
          )}
        </View>

        <View className="mt-5 gap-3">
          <Button
            title="Take Photo"
            icon="camera"
            loading={busy}
            onPress={() => void takePhoto()}
          />
          <Button
            title="Choose from Gallery"
            variant="secondary"
            icon="images-outline"
            onPress={() => void pickFromGallery()}
          />
        </View>

        <View className="flex-row items-center justify-between">
          <SectionLabel title="Last Scan" />
          {records.length > 0 && (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="View History"
              onPress={() => router.push("/history")}
            >
              <Text className="mt-7 text-[14px] font-semibold text-brand-mid">
                View History
              </Text>
            </Pressable>
          )}
        </View>

        {lastScan ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${lastScan.title}, ${issueCountLabel(lastScan.issueCount)}`}
            onPress={() =>
              router.push({
                pathname: "/report/[id]",
                params: { id: lastScan.id },
              })
            }
          >
            <Card>
              <View className="flex-row items-center gap-3">
                {lastScan.imageUri ? (
                  <Image
                    source={{ uri: lastScan.imageUri }}
                    className="h-14 w-14 rounded-lg bg-surface-mint"
                    accessibilityLabel=""
                  />
                ) : (
                  <View className="h-14 w-14 items-center justify-center rounded-lg bg-surface-mint">
                    <Ionicons
                      name="image-outline"
                      size={22}
                      color={colors.brandMid}
                    />
                  </View>
                )}
                <View className="flex-1">
                  <Text
                    className="text-[16px] font-semibold text-ink"
                    numberOfLines={1}
                  >
                    {lastScan.title}
                  </Text>
                  <View className="mt-1 flex-row items-center gap-1.5">
                    <Ionicons
                      name={
                        lastScan.issueCount > 0 ? "warning" : "checkmark-circle"
                      }
                      size={14}
                      color={
                        lastScan.issueCount > 0
                          ? colors.severityHigh
                          : colors.severityLow
                      }
                    />
                    <Text
                      className="text-[13px] font-medium"
                      style={{
                        color:
                          lastScan.issueCount > 0
                            ? colors.severityHigh
                            : colors.severityLow,
                      }}
                    >
                      {issueCountLabel(lastScan.issueCount)}
                    </Text>
                  </View>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.inkFaint}
                />
              </View>
            </Card>
          </Pressable>
        ) : (
          <Text className="mt-7 text-[14px] text-ink-muted">
            Your finished scans will show up here.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
