import EventCardMain from "@/components/EventCardMain";
import { useLastCreatedEvent } from "@/stores/eventStore";
import { router, useLocalSearchParams } from "expo-router";
import React from 'react';
import { Dimensions, Image, ImageBackground, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EventCreated = () => {
  const { width, height } = Dimensions.get("window");
  const { isPendingRequest } = useLocalSearchParams<{ isPendingRequest?: string }>();
  const lastCreatedEvent = useLastCreatedEvent();

  // A pending facility booking: no event exists yet, waiting for approval
  const isFacilityRequest = isPendingRequest === "true";
  
  return (
    <ImageBackground
    source={require("@/assets/images/dark-bg.jpg")}
    style={{ width: width, height: height, flex: 1 }}
    resizeMode="cover"
  >
    <StatusBar barStyle={"light-content"} />
      <SafeAreaView className="flex-1 items-center p-4">
        <Image
          source={require("@/assets/images/Runbout_Man_white-01.png")}
          resizeMode="contain"
          className="mt-8 h-32 w-32"
        />

        <Text className="mt-10 text-5xl font-bold text-white">
          {isFacilityRequest ? "Request Sent!" : "All Set!"}
        </Text>
        <Text className="mt-6 text-xl text-white text-center">
          {isFacilityRequest
            ? "Your booking request has been submitted and is pending approval from the facility. You'll be notified once a decision is made."
            : "Your event has been created"}
        </Text>

        {isFacilityRequest ? (
          <View className="mt-8 items-center px-6">
            <Text className="text-base text-[#969696] text-center">
              Once approved, the event will appear in your upcoming events.
            </Text>
          </View>
        ) : lastCreatedEvent ? (
          <View className="mt-8">
            <EventCardMain event={lastCreatedEvent} />
          </View>
        ) : (
          <View className="mt-8 items-center">
            <Text className="text-lg text-white">Loading event details...</Text>
          </View>
        )}
{/* navigation buttonsr */}
        <View className="mt-24 flex-row items-center justify-between gap-x-12">
          <TouchableOpacity className="items-center gap-y-2" onPress={()=>{
            try {
              router.dismissAll();
              router.replace("/(app)/(tabs)/(home)");
            } catch (error) {
              console.error("Navigation error:", error);
            }
          }}>
            <Image source={require("@/assets/images/icons/sports/Runbout_Icons__Home.png")} 
            className="h-10 w-10"
            resizeMode="contain"
            tintColor="#969696"
            />
            <View className="items-center">
              <Text className="text-[#969696]">Go</Text>
              <Text className="text-[#969696]">Home</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity className="items-center gap-y-2" onPress={()=>{
            try {
              router.dismissAll();
              router.replace("/(app)/(tabs)/(create)");
            } catch (error) {
              console.error("Navigation error:", error);
            }
          }}>
            <Image source={require("@/assets/images/icons/sports/Runbout_Icons__Create.png")} 
            className="h-10 w-10"
            resizeMode="contain"
            tintColor="#00B0FF"
            />
            <View className="items-center">
              <Text className="text-[#00B0FF]">Create</Text>
              <Text className="text-[#00B0FF]">New Event</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity className="items-center gap-y-2" onPress={()=>{
            try {
              router.dismissAll();
              router.replace("/(app)/(tabs)/(events)");
            } catch (error) {
              console.error("Navigation error:", error);
            }
          }}>
            <Image source={require("@/assets/images/icons/sports/Runbout_Icons__Events.png")} 
            className="h-10 w-10"
            resizeMode="contain"
            tintColor="#969696"
            />
            <View className="items-center">
              <Text className="text-[#969696]">View</Text>
              <Text className="text-[#969696]">Events</Text>
            </View>
          </TouchableOpacity>

        </View>
      </SafeAreaView>
  </ImageBackground>
  );
}

export default EventCreated