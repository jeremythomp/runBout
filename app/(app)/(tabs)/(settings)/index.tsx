import React from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Settings = () => {
  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-1 items-center justify-center">
        <Text className="text-2xl font-bold text-white">Settings</Text>
        <Text className="mt-4 text-lg text-gray-300">App settings and preferences</Text>
      </View>
    </SafeAreaView>
  );
};

export default Settings;