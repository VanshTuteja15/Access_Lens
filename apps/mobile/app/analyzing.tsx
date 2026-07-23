import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { PrimaryButton } from "../components/PrimaryButton";
import { analyzeImage } from "../lib/api";
import { setScanSession } from "../lib/session";

const STEPS = [
  "Sending image to AccessLens…",
  "Llama is reading the text…",
  "Scoring contrast & readability…",
];

export default function AnalyzingScreen() {
  const router = useRouter();
  const { uri, source } = useLocalSearchParams<{
    uri: string;
    source: "camera" | "upload";
  }>();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uri) {
      setError("Missing image.");
      return;
    }

    // Router params may encode file:// / content:// URIs
    const imageUri = (() => {
      try {
        return decodeURIComponent(uri);
      } catch {
        return uri;
      }
    })();

    const tick = setInterval(() => {
      setStep((s) => (s + 1) % STEPS.length);
    }, 1800);

    let cancelled = false;

    (async () => {
      try {
        const report = await analyzeImage(imageUri, source ?? "upload");
        if (cancelled) return;
        setScanSession({ report, localImageUri: imageUri });
        router.replace(`/report/${report.id}`);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Analysis failed");
      } finally {
        clearInterval(tick);
      }
    })();

    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [uri, source, router]);

  if (error) {
    return (
      <View className="flex-1 justify-center bg-brand-canvas px-5">
        <Text className="text-lg font-semibold text-brand-dark">
          Analysis didn’t finish
        </Text>
        <Text className="mt-2 text-base text-brand-muted">{error}</Text>
        <View className="mt-6 gap-3">
          <PrimaryButton
            title="Try again"
            onPress={() => {
              setError(null);
              setStep(0);
              router.replace({
                pathname: "/analyzing",
                params: { uri: uri ?? "", source: source ?? "upload" },
              });
            }}
          />
          <PrimaryButton
            title="New scan"
            variant="secondary"
            onPress={() => router.replace("/")}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center bg-brand-canvas px-5">
      <ActivityIndicator size="large" color="#0B6E6E" />
      <Text
        className="mt-6 text-center text-base text-brand-dark"
        accessibilityLiveRegion="polite"
      >
        {STEPS[step]}
      </Text>
      <View className="mt-8 w-full max-w-sm">
        <PrimaryButton
          title="Cancel"
          variant="secondary"
          onPress={() => router.replace("/")}
        />
      </View>
    </View>
  );
}
