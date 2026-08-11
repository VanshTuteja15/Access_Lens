import { useLocalSearchParams, useRouter } from "expo-router";
import { Image, Text, View } from "react-native";
import { PrimaryButton } from "../components/PrimaryButton";

export default function CaptureConfirmScreen() {
  const router = useRouter();
  const { uri } = useLocalSearchParams<{ uri: string }>();

  if (!uri) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-canvas px-5">
        <Text className="text-brand-dark">No photo found.</Text>
        <View className="mt-4">
          <PrimaryButton title="Back to Scan" onPress={() => router.replace("/scan")} />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-4">
      <Image
        source={{ uri }}
        accessibilityLabel="Captured photo ready to analyze"
        className="h-80 w-full rounded-xl"
        resizeMode="contain"
      />
      <View className="mt-6 gap-3">
        <PrimaryButton
          title="Analyze"
          onPress={() =>
            router.push({
              pathname: "/analyzing",
              params: { uri, source: "camera" },
            })
          }
        />
        <PrimaryButton
          title="Retake"
          variant="secondary"
          onPress={() => router.replace("/scan")}
        />
      </View>
    </View>
  );
}
