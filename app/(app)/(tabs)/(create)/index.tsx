import CreateEventForm from "@/components/CreateEventForm";
import { CreateEventFormData } from "@/schemas/event";
import { findClosestFacility } from "@/services/FacilityService";
import { Ionicons } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { router } from "expo-router";
import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const Create = () => {
  const handleEventSubmit = async (data: CreateEventFormData) => {
    try {
      // Check if location is near a registered facility
      const [latitude, longitude] = data.location.coordinates;
      const closestFacility = await findClosestFacility(latitude, longitude);

      const currentUserId = getAuth().currentUser?.uid;
      const isOwnFacility = !!(closestFacility && currentUserId && closestFacility.id === currentUserId);

      if (closestFacility && !isOwnFacility) {
        router.push({
          pathname: "/(app)/(tabs)/(create)/facilityOptions",
          params: { eventData: JSON.stringify(data) }
        });
      } else {
        router.push({
          pathname: "/(app)/(tabs)/(create)/confirm",
          params: { eventData: JSON.stringify(data) }
        });
      }
    } catch (error: any) {
      if (error?.code !== 'firestore/permission-denied') {
        console.error("Error checking for facility:", error);
      }
      // On error, proceed to confirm page
      router.push({
        pathname: "/(app)/(tabs)/(create)/confirm",
        params: { eventData: JSON.stringify(data) }
      });
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="mx-5 my-5 flex-row items-center justify-between">
          <Text className="text-3xl font-bold">Create</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="close" size={28} color={"#3B3B38"} />
          </TouchableOpacity>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 32, paddingBottom: 40 }}
        >
          <View className="mx-auto w-full max-w-sm">
            <CreateEventForm onSubmit={handleEventSubmit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default Create;
