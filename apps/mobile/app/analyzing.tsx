import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Button } from "../components/ui/Button";
import { analyzeImage } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useScans } from "../lib/scans";
import { useSettings } from "../lib/settings";
import { colors } from "../lib/theme";

const STEPS = [
  "Sending image to Design Lens…",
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
  const { token } = useAuth();
  const { settings } = useSettings();
  const { setCurrent, save } = useScans();

  useEffect(() => {
    if (!uri) {
      setError("Missing image.");
      return;
    }
    if (!token) {
      setError("Sign in to continue.");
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
        const report = await analyzeImage({
          uri: imageUri,
          source: source ?? "upload",
          token,
          contrastStandard: settings.contrastStandard,
        });
        if (cancelled) return;
        setCurrent({ report, localImageUri: imageUri });
        if (settings.saveToHistory) {
          await save(report, imageUri);
        }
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
  }, [
    uri,
    source,
    router,
    token,
    settings.contrastStandard,
    settings.saveToHistory,
    setCurrent,
    save,
  ]);

  if (error) {
    return (
      <View className="flex-1 justify-center bg-surface-canvas px-5">
        <Text className="text-[18px] font-semibold text-ink">
          Analysis didn’t finish
        </Text>
        <Text className="mt-2 text-[15px] text-ink-muted">{error}</Text>
        <View className="mt-6 gap-3">
          <Button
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
          <Button
            title="New scan"
            variant="secondary"
            onPress={() => router.replace("/")}
          />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 items-center justify-center bg-surface-canvas px-5">
      <ActivityIndicator size="large" color={colors.brand} />
      <Text
        className="mt-6 text-center text-[16px] text-ink"
        accessibilityLiveRegion="polite"
      >
        {STEPS[step]}
      </Text>
      <View className="mt-8 w-full max-w-sm">
        <Button
          title="Cancel"
          variant="secondary"
          onPress={() => router.replace("/")}
        />
      </View>
    </View>
  );
}
