import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";

export default function CaptureConfirmScreen() {
  const router = useRouter();
  const { uri, source } = useLocalSearchParams<{
    uri: string;
    source: "camera" | "upload";
  }>();

  if (!uri) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-surface-canvas px-5">
        <Text className="text-ink">No photo found.</Text>
        <View className="mt-4">
          <Button title="Back to Scan" onPress={() => router.replace("/")} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas px-5 pt-4">
      <Image
        source={{ uri }}
        accessibilityLabel="Captured photo ready to analyze"
        className="h-80 w-full rounded-2xl bg-surface-mint"
        resizeMode="contain"
      />
      <View className="mt-6 gap-3">
        <Button
          title="Analyze"
          icon="sparkles-outline"
          onPress={() =>
            router.push({
              pathname: "/analyzing",
              params: { uri, source: source ?? "upload" },
            })
          }
        />
        <Button
          title="Retake"
          variant="secondary"
          onPress={() => router.replace("/")}
        />
      </View>
    </SafeAreaView>
  );
}
