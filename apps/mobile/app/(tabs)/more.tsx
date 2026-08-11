import { Text, View } from "react-native";
import { getApiUrl } from "../../lib/api";

export default function MoreScreen() {
  return (
    <View className="flex-1 bg-brand-canvas px-5 pt-6">
      <Text className="text-2xl font-bold text-brand-dark">About</Text>
      <Text className="mt-3 text-base leading-6 text-brand-muted">
        AccessLens helps non-experts spot accessibility barriers in photos of
        signs, menus, slides, and UI screenshots — then suggests plain-language
        fixes.
      </Text>

      <Text className="mt-8 text-lg font-semibold text-brand-dark">
        How to get a good scan
      </Text>
      <Text className="mt-2 text-base leading-6 text-brand-muted">
        Use bright, even lighting. Fill the frame with the text. Steady the
        camera. On web, upload a clear PNG or JPG screenshot.
      </Text>

      <Text className="mt-8 text-lg font-semibold text-brand-dark">Privacy</Text>
      <Text className="mt-2 text-base leading-6 text-brand-muted">
        Images are sent to your AccessLens API for analysis, then discarded on
        the server. Your device keeps the local photo for report overlays. No
        account is required in this version.
      </Text>

      <Text className="mt-8 text-xs text-brand-muted">
        API: {getApiUrl()}
      </Text>
    </View>
  );
}
