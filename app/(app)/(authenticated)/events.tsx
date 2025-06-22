import React from "react";
import { View, Text, SafeAreaView } from "react-native";

const Events = () => {
  return (
    <SafeAreaView className="flex-1 bg-black">
      <View className="flex-1 items-center justify-center">
        <Text className="text-2xl font-bold text-white">Events</Text>
        <Text className="mt-4 text-lg text-gray-300">Browse and join events</Text>
      </View>
    </SafeAreaView>
  );
};

export default Events;