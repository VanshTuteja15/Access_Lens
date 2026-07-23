import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Text, View } from "react-native";
import { PrimaryButton } from "../components/PrimaryButton";

export default function UploadScreen() {
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick() {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setUri(result.assets[0].uri);
    }
  }

  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-6">
      <Text className="text-base leading-6 text-brand-muted">
        Upload a screenshot of a website or app screen.
      </Text>

      {!uri ? (
        <View className="mt-8">
          <PrimaryButton title="Choose image" onPress={() => void pick()} />
        </View>
      ) : (
        <View className="mt-6 flex-1">
          <Image
            source={{ uri }}
            accessibilityLabel="Selected image ready to analyze"
            className="h-64 w-full rounded-xl"
            resizeMode="contain"
          />
          <View className="mt-6 gap-3">
            <PrimaryButton
              title="Analyze"
              onPress={() =>
                router.push({
                  pathname: "/analyzing",
                  params: { uri, source: "upload" },
                })
              }
            />
            <PrimaryButton
              title="Choose another"
              variant="secondary"
              onPress={() => void pick()}
            />
          </View>
        </View>
      )}

      {error && (
        <Text className="mt-4 text-sm text-severity-high" accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}
