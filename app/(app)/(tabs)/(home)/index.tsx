import { useUserWelcome } from "@/hooks/useUserWelcome";
import { getAuth, signOut } from "@react-native-firebase/auth";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Page = () => {
  const [loading, setLoading] = useState(false);
  const { initials, firstName, greeting } = useUserWelcome();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      setLoading(true);
      const auth = getAuth();
      await signOut(auth);
      router.replace("/");
    } catch (error) {
      console.error("Error signing out:", error);
      Alert.alert("Error", "Failed to sign out. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="mx-8 flex-1">
      <View className="flex-row items-center justify-end gap-x-6">
        {/* Notifications */}
        <TouchableOpacity>
          <Image
            source={require("@/assets/images/icons/sports/Runbout_Icons__Notifications.png")}
            style={{ width: 32, height: 32 }}
            resizeMode="contain"
          />
        </TouchableOpacity>

        {/* Profile Avatar */}
        <TouchableOpacity onPress={() => router.push("/(app)/profile")}>
          <View className="h-12 w-12 items-center justify-center rounded-full bg-[#00B0FF]">
            <Text className="text-lg font-bold text-white">{initials}</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Welcome Message */}
      <View className="mt-8">
        <Text className="text-2xl font-normal text-gray-800">
          {greeting}
        </Text>
        <Text className="mt-1 text-4xl font-bold text-black">
          {firstName}!
        </Text>
      </View>

      {/* Navigation Examples */}
      <View className="mt-8 space-y-4">
        <TouchableOpacity
          onPress={() => router.push("/(app)/profile")}
          className="rounded-lg bg-blue-500 px-6 py-3"
        >
          <Text className="text-center font-semibold text-white">
            View Profile
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          onPress={() => router.push("./event-details")}
          className="rounded-lg bg-green-500 px-6 py-3"
        >
          <Text className="text-center font-semibold text-white">
            View Event Details
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={handleSignOut}
        disabled={loading}
        className="mt-4 rounded-lg bg-red-500 px-6 py-3"
      >
        <Text className="text-center font-semibold text-white">
          {loading ? "Signing Out..." : "Sign Out"}
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default Page;

