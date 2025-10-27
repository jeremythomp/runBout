import { CreateEventFormData } from "@/schemas/event";
import { useCreateEvent, useCreateEventError, useIsCreatingEvent } from "@/stores/eventStore";
import { SPORTS_ICONS } from "@/utils/icons";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SPORTS_LIST = [
  { id: "basketball", name: "Basketball" },
  { id: "cricket", name: "Cricket" },
  { id: "football", name: "Football" },
  { id: "hockey", name: "Hockey" },
  { id: "hiking", name: "Hiking" },
  { id: "circuit-training", name: "Circuit Training" },
  { id: "road-tennis", name: "Road Tennis" },
  { id: "pickleball", name: "Pickleball" },
  { id: "running", name: "Running" },
  { id: "skating", name: "Skating" },
  { id: "tennis", name: "Tennis" },
  { id: "volleyball", name: "Volleyball" },
];

const ConfirmEventCreation = () => {
  const { eventData } = useLocalSearchParams();
  const createEvent = useCreateEvent();
  const isCreating = useIsCreatingEvent();
  const createEventError = useCreateEventError();

  // Parse the event data from the route params
  const data: CreateEventFormData = eventData
    ? JSON.parse(eventData as string)
    : null;

  if (!data) {
    // If no data, navigate back to create screen
    router.replace("/(app)/(tabs)/(create)");
    return null;
  }

  const selectedSport = SPORTS_LIST.find((sport) => sport.id === data.type);

  const formatDateTime = (date: Date) => {
    const dateObj = new Date(date);
    return dateObj.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleConfirmCreate = async () => {
    // Validate data before attempting to create
    if (!data) {
      Alert.alert("Error", "No event data found. Please go back and try again.", [
        { text: "OK" }
      ]);
      return;
    }

    // Basic validation checks
    const validationErrors = [];
    if (!data.name?.trim()) validationErrors.push("Event name is required");
    if (!data.type) validationErrors.push("Event type is required");
    if (!data.location) validationErrors.push("Event location is required");
    if (!data.startsAt) validationErrors.push("Start time is required");
    if (!data.endsAt) validationErrors.push("End time is required");
    if (data.maxParticipants < 1) validationErrors.push("Max participants must be at least 1");
    
    if (validationErrors.length > 0) {
      Alert.alert(
        "Validation Error", 
        `Please fix the following issues:\n\n• ${validationErrors.join('\n• ')}`,
        [{ text: "OK" }]
      );
      return;
    }

    try {
      await createEvent(data);

      // Navigate to the event created screen
      router.navigate("/(app)/eventCreated");
    } catch (error) {
      console.error("Error creating event:", error);
      
      let errorMessage = "Failed to create event. Please try again.";
      
      // Check for specific error types
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (createEventError) {
        errorMessage = createEventError;
      }
      
      // Add more context for common errors
      if (errorMessage.includes("No authenticated user")) {
        errorMessage = "You must be logged in to create events. Please log in and try again.";
      } else if (errorMessage.includes("permission")) {
        errorMessage = "You don't have permission to create events. Please check your account settings.";
      } else if (errorMessage.includes("network")) {
        errorMessage = "Network error. Please check your internet connection and try again.";
      }
      
      Alert.alert(
        "Error Creating Event", 
        errorMessage,
        [
          { text: "OK" },
          {
            text: "View Details",
            onPress: () => {
              Alert.alert(
                "Error Details",
                `Full error: ${JSON.stringify(error, null, 2)}\n\nEvent data: ${JSON.stringify(data, null, 2)}`,
                [{ text: "OK" }]
              );
            }
          }
        ]
      );
    }
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-[#EBEFF2]">
      <View className="mx-5 my-5">
        <View className="flex-row items-center justify-between">
          <TouchableOpacity onPress={handleGoBack}>
            <Ionicons name="arrow-back" size={24} color={"#3B3B38"} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.navigate("/(app)/(tabs)/(home)")}
          >
            <Ionicons name="close" size={24} color={"#3B3B38"} />
          </TouchableOpacity>
        </View>
        <Text className="mt-4 text-3xl font-bold">Confirm Event</Text>
      </View>

      <ScrollView className="flex-1 px-8">
        <View className="mx-auto w-full max-w-sm gap-y-4">
          <View className="border-b border-[#969696] pb-4">
            <Text>{data.location.name}</Text>
          </View>
          {/* Event Name */}

          {/* Event Type */}
          <View className="rounded-xl border border-[#9D9D9D] p-2">
            <View className="flex-row items-center">
              {selectedSport && (
                <>
                  <Image
                    source={
                      SPORTS_ICONS[
                        selectedSport.id as keyof typeof SPORTS_ICONS
                      ]
                    }
                    className="mr-3 h-6 w-6"
                    resizeMode="contain"
                  />
                  <Text className="text-gray-600">{selectedSport.name}</Text>
                </>
              )}
            </View>
          </View>

          {/* Date & Time */}
          <View className="rounded-xl border border-[#9D9D9D] p-2">
            <Text className="text-gray-600">
              Starts: {formatDateTime(data.startsAt)}
            </Text>
            <Text className="text-gray-600">
              Ends: {formatDateTime(data.endsAt)}
            </Text>
          </View>

          {/* Location */}
          <View className="rounded-xl border border-[#9D9D9D] p-2">
            <Text className="text-gray-600">
              {data.location.address ||
                `${data.location.coordinates[0].toFixed(
                  4
                )}, ${data.location.coordinates[1].toFixed(4)}`}
            </Text>
          </View>

          {/* Description */}
          {data.description && (
            <View className="rounded-xl border border-[#9D9D9D] p-2">
              <Text className="text-gray-600">{data.description}</Text>
            </View>
          )}

          {/* Event Details */}
          <View className="rounded-xl border border-[#9D9D9D] p-2">
            <Text className="text-gray-600">
              Max Participants: {data.maxParticipants}
            </Text>
            <Text className="text-gray-600">Visibility: {data.visibility}</Text>
            {data.participants && data.participants.length > 0 && (
              <Text className="text-gray-600">
                Invited: {data.participants.length} friends
              </Text>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Fixed bottom buttons */}
      <View className="px-8 pb-8">
        <View className="mx-auto w-full max-w-sm">
          <View className="w-full flex-row gap-x-2">
            <TouchableOpacity className="w-3/4 items-center justify-center rounded-lg bg-[#51F582] p-2" onPress={()=>router.back()}>
              <Text className="text-lg font-bold text-black">Go back & Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              className="w-1/4 items-center justify-center rounded-lg bg-black p-2" 
              onPress={handleConfirmCreate}
              disabled={isCreating}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Text className="text-lg font-bold text-white">Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default ConfirmEventCreation;
