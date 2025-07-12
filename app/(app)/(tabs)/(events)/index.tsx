import { router } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Events = () => {
  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-1 items-center justify-center">
        <Text className="text-2xl font-bold text-white">Events</Text>
        <Text className="mt-4 text-lg text-gray-300">Browse and join events</Text>
        
        <TouchableOpacity
          onPress={() => router.push("/(app)/profile")}
          className="mt-8 rounded-lg bg-blue-500 px-6 py-3"
        >
          <Text className="text-center font-semibold text-white">
            View Profile (Shared)
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default Events;