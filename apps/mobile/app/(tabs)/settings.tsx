import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "../../components/ui/Button";
import { Card, SectionLabel } from "../../components/ui/Card";
import { Field } from "../../components/ui/Field";
import { NavRow, ReadOnlyRow, SwitchRow } from "../../components/ui/SettingRow";
import { useAuth } from "../../lib/auth";
import { alertMessage, confirmDestructive } from "../../lib/confirm";
import { isValidPassword, PASSWORD_HINT } from "../../lib/password";
import { CONTRAST_STANDARD_LABEL, useSettings } from "../../lib/settings";
import { colors } from "../../lib/theme";
import type { ContrastStandard } from "../../lib/types";

function Divider() {
  return <View className="ml-4 h-px bg-line" />;
}

function ContrastStandardRow({
  value,
  onChange,
}: {
  value: ContrastStandard;
  onChange: (next: ContrastStandard) => void;
}) {
  return (
    <View className="flex-row items-center justify-between px-4 py-3.5">
      <View className="mr-3 flex-1">
        <Text className="text-[16px] text-ink">Contrast Standard</Text>
        <Text className="mt-0.5 text-[14px] font-semibold text-brand-mid">
          {CONTRAST_STANDARD_LABEL[value]}
        </Text>
      </View>
      <View className="gap-1">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use stricter contrast standard"
          disabled={value === "AAA"}
          onPress={() => onChange("AAA")}
          hitSlop={6}
        >
          <Ionicons
            name="chevron-up"
            size={18}
            color={value === "AAA" ? colors.lineStrong : colors.inkFaint}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use standard contrast standard"
          disabled={value === "AA"}
          onPress={() => onChange("AA")}
          hitSlop={6}
        >
          <Ionicons
            name="chevron-down"
            size={18}
            color={value === "AA" ? colors.lineStrong : colors.inkFaint}
          />
        </Pressable>
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { user, signOut, resetPassword } = useAuth();
  const { settings, update } = useSettings();
  const [showResetForm, setShowResetForm] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  function confirmSignOut() {
    confirmDestructive({
      title: "Sign Out",
      message: "You’ll need to sign in again to run new scans.",
      confirmLabel: "Sign Out",
      onConfirm: () => void signOut(),
    });
  }

  function toggleResetForm() {
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowResetForm((open) => !open);
  }

  async function handleResetPassword() {
    if (resetting) return;

    if (newPassword !== confirmPassword) {
      alertMessage("Passwords don't match", "New password and confirm password must be the same.");
      return;
    }
    if (!isValidPassword(newPassword)) {
      alertMessage("Password too weak", PASSWORD_HINT);
      return;
    }

    setResetting(true);
    try {
      await resetPassword(oldPassword, newPassword);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowResetForm(false);
      alertMessage("Password Updated", "Your password has been changed. Please sign in again.", () => {
        void signOut();
      });
    } catch (err) {
      alertMessage(
        "Couldn't update password",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-surface-canvas"
      contentContainerClassName="px-5 pb-10 pt-5"
    >
      <SectionLabel title="Account" />
      <Card flush>
        <ReadOnlyRow label="Email Address" value={user?.email ?? ""} />
        <Divider />
        <NavRow
          label="Reset Password"
          icon={showResetForm ? "chevron-down" : "chevron-forward"}
          onPress={toggleResetForm}
        />
        <Divider />
        <NavRow
          label="Sign Out"
          destructive
          icon="chevron-forward"
          onPress={confirmSignOut}
          last
        />
      </Card>
      {showResetForm && (
        <View className="mt-3 rounded-2xl bg-white p-4">
          <Field
            label="Old Password"
            value={oldPassword}
            onChangeText={setOldPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <Field
            label="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoCapitalize="none"
            hint={PASSWORD_HINT}
          />
          <Field
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
          />
          <Button
            title="Update Password"
            onPress={handleResetPassword}
            loading={resetting}
          />
        </View>
      )}

      <SectionLabel title="Scanning" />
      <Card flush>
        <SwitchRow
          label="Save scans to History"
          checked={settings.saveToHistory}
          onChange={(next) => update("saveToHistory", next)}
        />
        <SwitchRow
          label="Auto-flash in low light"
          checked={settings.autoFlash}
          onChange={(next) => update("autoFlash", next)}
        />
        <ContrastStandardRow
          value={settings.contrastStandard}
          onChange={(next) => update("contrastStandard", next)}
        />
      </Card>

      <SectionLabel title="Notifications" />
      <Card flush>
        <SwitchRow
          label="Scan complete alerts"
          checked={settings.scanCompleteAlerts}
          onChange={(next) => update("scanCompleteAlerts", next)}
          last
        />
      </Card>

      <View className="mt-7 rounded-2xl bg-surface-mint p-4">
        <Text className="text-[16px] font-bold text-brand-deep">Pro Tip</Text>
        <Text className="mt-1.5 text-[14px] leading-[20px] text-brand-deep">
          Use WCAG AAA for maximum readability and inclusivity.
        </Text>
      </View>
    </ScrollView>
  );
}
