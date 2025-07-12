import CreateEventForm from "@/components/CreateEventForm";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Create = () => {
  const handleEventSubmit = (data: { eventName: string }) => {
    Alert.alert("Success", `Event "${data.eventName}" created!`);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <View className="mx-5 my-5 flex-row items-center justify-between">
        <Text className="text-3xl font-bold">Create</Text>
        <TouchableOpacity onPress={()=>router.navigate('/(app)/home')}>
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