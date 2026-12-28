import { AccountBlockedReason } from "@/utils/accountBlocked";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import type { ReactElement } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const COPY: Record<
  AccountBlockedReason,
  { title: string; body: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  suspended: {
    title: "Account suspended",
    body: "Your account has been suspended. You cannot sign in or create events until a platform administrator restores your access. Contact support if you believe this is a mistake.",
    icon: "ban",
  },
  deactivated: {
    title: "Account deactivated",
    body: "This account has been deactivated and is no longer available to sign in. Your data is preserved. Contact support if you need help restoring access.",
    icon: "person-remove-outline",
  },
};

function parseReason(
  value: string | string[] | undefined
): AccountBlockedReason {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "deactivated" ? "deactivated" : "suspended";
}

export default function AccountBlockedScreen(): ReactElement {
  const { reason: reasonParam } = useLocalSearchParams<{ reason?: string }>();
  const reason = parseReason(reasonParam);
  const { title, body, icon } = COPY[reason];

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center px-10">
        <View className="mb-5 h-[72px] w-[72px] items-center justify-center rounded-full bg-[#FFF6E0]">
          <Ionicons
            name={icon}
            size={36}
            color={reason === "deactivated" ? "#C03939" : "#B88B0B"}
          />
        </View>
        <Text className="mb-3 text-center text-[22px] font-bold text-[#1A1A1A]">
          {title}
        </Text>
        <Text className="text-center text-[15px] leading-[22px] text-[#626670]">
          {body}
        </Text>
        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          className="mt-8 rounded-xl bg-[#00B0FF] px-8 py-3.5"
          style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
        >
          <Text className="text-center text-[15px] font-semibold text-white">
            Back to sign in
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
