import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { useAuth } from "../lib/auth";
import { isValidPassword, PASSWORD_HINT } from "../lib/password";
import { colors } from "../lib/theme";

export default function SignUpScreen() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError(null);
    setLoading(true);
    try {
      await signUp(email.trim(), password, displayName.trim() || undefined);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-1 justify-center px-6"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-8 items-center">
            <Ionicons name="eye-outline" size={32} color={colors.brand} />
            <Text className="mt-2 text-[26px] font-bold text-brand">
              Design Lens
            </Text>
            <Text className="mt-1 text-[15px] text-ink-muted">
              Create an account to get started
            </Text>
          </View>

          <Field
            label="Name (optional)"
            value={displayName}
            onChangeText={setDisplayName}
            autoComplete="name"
            placeholder="Ada Lovelace"
          />
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password-new"
            hint={PASSWORD_HINT}
            placeholder="••••••••"
          />

          {error && (
            <Text
              className="mb-3 text-[14px] font-medium text-danger"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Text>
          )}

          <Button
            title="Create Account"
            loading={loading}
            disabled={!email || !isValidPassword(password)}
            onPress={() => void onSubmit()}
          />

          <View className="mt-5 flex-row justify-center gap-1.5">
            <Text className="text-[14px] text-ink-muted">
              Already have an account?
            </Text>
            <Link href="/sign-in" replace>
              <Text className="text-[14px] font-semibold text-brand">
                Sign in
              </Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
