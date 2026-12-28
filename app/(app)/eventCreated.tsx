import EventCardMain from "@/components/EventCardMain";
import { useLastCreatedEvent } from "@/stores/eventStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from 'react';
import { Alert, Dimensions, Image, ImageBackground, Share, StatusBar, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const EventCreated = () => {
  const { width, height } = Dimensions.get("window");
  const { isPendingRequest, confirmationNumber } = useLocalSearchParams<{
    isPendingRequest?: string;
    confirmationNumber?: string;
  }>();
  const lastCreatedEvent = useLastCreatedEvent();
  const [copied, setCopied] = useState(false);

  // A pending facility booking: no event exists yet, waiting for approval
  const isFacilityRequest = isPendingRequest === "true";

  const handleShareConfirmation = async () => {
    if (!confirmationNumber) return;
    try {
      await Share.share({
        message: `runBout booking confirmation: ${confirmationNumber}`,
      });
    } catch {
      // Share cancelled — no action needed
    }
  };

  const handleCopyConfirmation = () => {
    if (!confirmationNumber) return;
    setCopied(true);
    Alert.alert("Confirmation number", confirmationNumber, [{ text: "OK" }]);
    setTimeout(() => setCopied(false), 3000);
  };
  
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
          <View className="mt-8 items-center px-6 w-full">
            {confirmationNumber ? (
              <View
                style={{
                  backgroundColor: "rgba(255,255,255,0.08)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.18)",
                  borderRadius: 16,
                  paddingVertical: 18,
                  paddingHorizontal: 24,
                  width: "100%",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Text style={{ color: "#969696", fontSize: 11, fontWeight: "600", letterSpacing: 1.2, textTransform: "uppercase" }}>
                  Confirmation Number
                </Text>
                <Text
                  selectable
                  style={{ color: "#FFFFFF", fontSize: 22, fontWeight: "800", letterSpacing: 2, fontFamily: "monospace" }}
                >
                  {confirmationNumber}
                </Text>
                <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={handleCopyConfirmation}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      backgroundColor: "rgba(255,255,255,0.12)",
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 20,
                    }}
                  >
                    <Ionicons name={copied ? "checkmark" : "copy-outline"} size={14} color="#FFFFFF" />
                    <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "600" }}>
                      {copied ? "Shown!" : "View"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleShareConfirmation}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      backgroundColor: "rgba(0,176,255,0.25)",
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 20,
                    }}
                  >
                    <Ionicons name="share-outline" size={14} color="#00B0FF" />
                    <Text style={{ color: "#00B0FF", fontSize: 12, fontWeight: "600" }}>Share</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
            <Text className="text-base text-[#969696] text-center mt-4">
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