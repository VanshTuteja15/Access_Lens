import { Link } from "expo-router";
import { Platform, Text, View } from "react-native";
import { PrimaryButton } from "../../components/PrimaryButton";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const router = useRouter();
  const isWeb = Platform.OS === "web";

  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-8">
      <Text
        accessibilityRole="header"
        className="text-4xl font-bold text-brand"
      >
        AccessLens
      </Text>
      <Text className="mt-3 max-w-md text-base leading-6 text-brand-muted">
        Find accessibility problems in the world around you—and fix them.
      </Text>

      <View className="mt-10 gap-3">
        {!isWeb && (
          <PrimaryButton
            title="Scan with camera"
            onPress={() => router.push("/scan")}
          />
        )}
        <PrimaryButton
          title="Upload screenshot"
          variant={isWeb ? "primary" : "secondary"}
          onPress={() => router.push("/upload")}
        />
      </View>

      <Text className="mt-8 text-sm leading-5 text-brand-muted">
        Good lighting and filling the frame improve results.
      </Text>

      {isWeb && (
        <Text className="mt-4 text-sm text-brand-muted">
          On web, use Upload — camera capture is available on Android.
        </Text>
      )}

      <Link href="/more" className="mt-6">
        <Text className="text-sm font-medium text-brand">About & help</Text>
      </Link>
    </View>
  );
}
