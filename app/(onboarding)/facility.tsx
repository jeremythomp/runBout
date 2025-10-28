import { AntDesign } from "@expo/vector-icons";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, updateDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  ImageBackground,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type DaySchedule = {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
};

const FacilityOnboarding = () => {
  const [facilityName, setFacilityName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const { width, height } = Dimensions.get("window");

  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>({
    Sunday: { isOpen: false, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Monday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Tuesday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Wednesday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Thursday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Friday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    Saturday: { isOpen: true, openTime: "07:00 AM", closeTime: "10:00 PM" },
    "Bank Holidays": { isOpen: false, openTime: "07:00 AM", closeTime: "10:00 PM" },
  });

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  useEffect(() => {
    const fetchFacilityData = async () => {
      try {
        const auth = getAuth();
        const user = auth.currentUser;

        if (user) {
          const db = getFirestore();
          const userDoc = await getDoc(doc(db, "users", user.uid));

          if (userDoc.exists()) {
            const userData = userDoc.data();
            setFacilityName(userData?.facilityName || "");
            setDescription(userData?.description || "");
          }
        }
      } catch (error) {
        console.error("Error fetching facility data:", error);
      }
    };

    fetchFacilityData();
  }, []);

  const toggleDay = (day: string) => {
    setSchedule(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        isOpen: !prev[day].isOpen,
      },
    }));
  };

  const handleContinue = async () => {
    if (!description.trim()) {
      Alert.alert("Required", "Please enter a facility description");
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (user) {
        const db = getFirestore();
        await updateDoc(doc(db, "users", user.uid), {
          description,
          openingHours: schedule,
          onboardingStep: 1, // First step completed
        });

        router.push("/(onboarding)/facility-step2");
      }
    } catch (error) {
      console.error("Error saving facility data:", error);
      Alert.alert("Error", "Failed to save data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderDayRow = (day: string) => {
    const dayData = schedule[day];

    return (
      <View key={day}>
        <View className="flex-row items-center py-3">
          {/* Custom Radio Button */}
          <TouchableOpacity
            onPress={() => toggleDay(day)}
            className="mr-3"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View 
              className="h-2.5 w-2.5 items-center justify-center rounded-full border"
              style={{ borderColor: dayData.isOpen ? '#00B0FF' : '#ACB2C0', borderWidth: 1 }}
            >
              {dayData.isOpen && (
                <View className="h-1.5 w-1.5 rounded-full bg-[#00B0FF]" />
              )}
            </View>
          </TouchableOpacity>

          {/* Day Name */}
          <Text className="flex-1 text-sm text-[#ACB2C0]">{day}</Text>

          {/* Time Display or Closed */}
          {dayData.isOpen ? (
            <View className="flex-row items-center">
              <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-[#22272D] px-3.5 py-1">
                <Text className="text-[10px] text-white">{dayData.openTime}</Text>
              </View>
              <Text className="mx-1 text-[10px] text-white">-</Text>
              <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-[#22272D] px-3.5 py-1">
                <Text className="text-[10px] text-white">{dayData.closeTime}</Text>
              </View>
            </View>
          ) : (
            <Text className="text-[10px] text-white">Closed</Text>
          )}
        </View>
        <View className="h-[1px] bg-black/25" />
      </View>
    );
  };

  return (
    <ImageBackground
      source={require("@/assets/images/dark-bg.jpg")}
      style={{ width: width, height: height, flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Back Arrow */}
          <View className="px-6 pt-3">
            <TouchableOpacity
              onPress={() => router.push("/(auth)/signupFacility")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="arrowleft" size={15} color="white" />
            </TouchableOpacity>
          </View>

          {/* Logo */}
          <View className="mb-4 items-center">
            <Image
              source={require("@/assets/images/Runbout_Man_white-01.png")}
              style={{ width: 50, height: 39 }}
              resizeMode="contain"
            />
          </View>

          {/* Progress Indicator */}
          <View className="mb-4 items-center">
            <Text className="text-[15px] text-[#00B0FF]">1/2</Text>
          </View>

          {/* Title */}
          <View className="mb-6 px-6">
            <Text className="text-center text-2xl font-semibold text-white">
              Tell us more about{'\n'}
              {facilityName || "Your Facility"}
            </Text>
          </View>

          {/* Description Input */}
          <View className="mb-6 px-6">
            <View className="rounded-lg bg-[#22272D] p-4">
              <Text className="mb-2 text-sm text-[#ACB2C0]">Description</Text>
              <TextInput
                className="min-h-[120px] text-white"
                placeholder=""
                placeholderTextColor="#ACB2C0"
                value={description}
                onChangeText={setDescription}
                multiline
                textAlignVertical="top"
              />
            </View>
          </View>

          {/* Opening Hours Section */}
          <View className="mb-8 px-6">
            <Text className="mb-3 text-[10px] font-bold tracking-[0.8px] text-[#00B0FF]">
              OPENING HOURS
            </Text>

            <View className="rounded-lg bg-[#22272D] px-5 py-2">
              {/* Sunday */}
              {renderDayRow("Sunday")}
              
              {/* Monday to Saturday */}
              {days.map(day => renderDayRow(day))}

              {/* Bank Holidays */}
              {renderDayRow("Bank Holidays")}
            </View>
          </View>

          {/* Continue Button */}
          <View className="px-10">
            <TouchableOpacity
              onPress={handleContinue}
              disabled={loading}
              className="items-center justify-center rounded-lg bg-[#00B0FF] py-2.5"
            >
              <Text className="text-lg font-bold text-white">
                {loading ? "Saving..." : "Continue"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
};

export default FacilityOnboarding;

