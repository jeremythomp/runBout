import CreateEventForm from "@/components/CreateEventForm";
import { CreateEventFormData } from "@/schemas/event";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Create = () => {
  const handleEventSubmit = (data: CreateEventFormData) => {
    // Navigate to confirm screen with the form data
    router.push({
      pathname: "/(app)/(tabs)/(create)/confirm",
      params: { eventData: JSON.stringify(data) }
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <View className="mx-5 my-5 flex-row items-center justify-between">
        <Text className="text-3xl font-bold">Create</Text>
        <TouchableOpacity onPress={()=>router.back()}>
          <Ionicons name="close" size={28} color={"#3B3B38"}/>
        </TouchableOpacity>
      </View>
      
      <View className="mt-8 px-8">
        <View className="mx-auto w-full max-w-sm">
          <CreateEventForm onSubmit={handleEventSubmit} />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default Create;
