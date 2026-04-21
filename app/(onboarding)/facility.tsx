import { facilityOnboardingStep1Schema } from "@/schemas/auth";
import {
  canonicalize,
  formatTimeDisplay,
  normalizeOpeningHours,
  parseTimeToMinutes,
} from "@/utils/openingHours";
import { AntDesign } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import DateTimePicker from "@react-native-community/datetimepicker";
import { getAuth } from "@react-native-firebase/auth";
import { doc, getDoc, getFirestore, updateDoc } from "@react-native-firebase/firestore";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const FacilityOnboarding = () => {
  const [facilityName, setFacilityName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentPickerDay, setCurrentPickerDay] = useState<string>("");
  const [currentPickerType, setCurrentPickerType] = useState<"open" | "close">("open");
  const [tempTime, setTempTime] = useState<Date>(new Date());

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(facilityOnboardingStep1Schema),
    defaultValues: {
      description: "",
      openingHours: {
        Sunday: { isOpen: false, openTime: "07:00", closeTime: "22:00" },
        Monday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
        Tuesday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
        Wednesday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
        Thursday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
        Friday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
        Saturday: { isOpen: true, openTime: "07:00", closeTime: "22:00" },
      },
    },
    mode: "onChange",
  });

  const schedule = watch("openingHours");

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
            if (userData?.description) {
              setValue("description", userData.description);
            }
            if (userData?.openingHours) {
              const normalized = normalizeOpeningHours(userData.openingHours);
              setValue("openingHours", normalized as never);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching facility data:", error);
      }
    };

    fetchFacilityData();
  }, [setValue]);

  const toggleDay = (day: string) => {
    const currentSchedule = watch("openingHours") as Record<string, { isOpen: boolean }>;
    setValue(
      `openingHours.${day}.isOpen` as never,
      !currentSchedule[day].isOpen as never,
    );
  };

  const parseTime = (timeStr: string): Date => {
    const minutes = parseTimeToMinutes(timeStr) ?? 7 * 60;
    const date = new Date();
    date.setHours(Math.floor(minutes / 60), minutes % 60, 0);
    return date;
  };

  const openTimePicker = (day: string, type: "open" | "close") => {
    const daySchedule = (schedule as Record<string, { openTime: string; closeTime: string }>)[day];
    const timeStr = daySchedule[type === "open" ? "openTime" : "closeTime"];
    setTempTime(parseTime(timeStr));
    setCurrentPickerDay(day);
    setCurrentPickerType(type);
    setShowTimePicker(true);
  };

  // Handle time change
  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }
    
    if (selectedTime) {
      if (Platform.OS === "android") {
        updateTime(selectedTime);
      } else {
        setTempTime(selectedTime);
      }
    }
  };

  const updateTime = (time: Date) => {
    const timeStr = canonicalize(time);
    const timeField = currentPickerType === "open" ? "openTime" : "closeTime";
    setValue(
      `openingHours.${currentPickerDay}.${timeField}` as never,
      timeStr as never,
    );
  };

  const handleConfirmTime = () => {
    updateTime(tempTime);
    setShowTimePicker(false);
  };

  const onSubmit = async (data: any) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (user) {
        const db = getFirestore();
        await updateDoc(doc(db, "users", user.uid), {
          description: data.description || "",
          openingHours: normalizeOpeningHours(data.openingHours),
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
    const dayData = (schedule as Record<string, { isOpen: boolean; openTime: string; closeTime: string }>)[day];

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
              <TouchableOpacity
                onPress={() => openTimePicker(day, "open")}
                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              >
                <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-[#22272D] px-3.5 py-1">
                  <Text className="text-[10px] text-white">{formatTimeDisplay(dayData.openTime)}</Text>
                </View>
              </TouchableOpacity>
              <Text className="mx-1 text-[10px] text-white">-</Text>
              <TouchableOpacity
                onPress={() => openTimePicker(day, "close")}
                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              >
                <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-[#22272D] px-3.5 py-1">
                  <Text className="text-[10px] text-white">{formatTimeDisplay(dayData.closeTime)}</Text>
                </View>
              </TouchableOpacity>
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
      style={{ flex: 1 }}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView className="flex-1">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Navigation row: back arrow left, close X right */}
          <View className="flex-row items-center justify-between px-6 pt-3">
            <TouchableOpacity
              onPress={() => router.push("/(auth)/signupFacility")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="arrow-left" size={15} color="white" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.replace("/(auth)")}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <AntDesign name="close" size={15} color="white" />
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
            <Text className="text-center text-2xl font-normal text-white">
              Tell us more about
            </Text>
            <Text className="text-center text-2xl font-bold text-white">
              {facilityName || "Your Facility"}
            </Text>
          </View>

          {/* Description Input */}
          <View className="mb-6 px-6">
            <Controller
              control={control}
              name="description"
              render={({ field: { onChange, value } }) => (
                <View>
                  <View className="rounded-lg bg-[#22272D] p-4">
                    <Text className="mb-2 text-sm text-[#ACB2C0]">Description</Text>
                    <TextInput
                      className="min-h-[120px] text-white"
                      placeholder=""
                      placeholderTextColor="#ACB2C0"
                      value={value || ""}
                      onChangeText={onChange}
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                  {errors.description && (
                    <Text className="mt-1 text-xs text-red-500">
                      {errors.description.message}
                    </Text>
                  )}
                </View>
              )}
            />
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
            </View>
          </View>

          {/* Continue Button */}
          <View className="px-10">
            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              className="items-center justify-center rounded-lg bg-[#00B0FF] py-2.5"
            >
              <Text className="text-lg font-bold text-white">
                {loading ? "Saving..." : "Continue"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Time Picker Modal - iOS */}
      {Platform.OS === "ios" && showTimePicker && (
        <Modal
          visible={showTimePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowTimePicker(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="rounded-t-[20px] bg-[#22272D] pb-8">
              <View className="flex-row items-center justify-between border-b border-black/25 px-5 py-4">
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text className="text-base font-semibold text-white">Cancel</Text>
                </TouchableOpacity>
                <Text className="text-base font-semibold text-white">
                  {currentPickerType === "open" ? "Open Time" : "Close Time"}
                </Text>
                <TouchableOpacity onPress={handleConfirmTime}>
                  <Text className="text-base font-semibold text-[#00B0FF]">Confirm</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempTime}
                mode="time"
                display="spinner"
                onChange={handleTimeChange}
                style={{ backgroundColor: "#22272D" }}
                textColor="white"
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Time Picker - Android */}
      {Platform.OS === "android" && showTimePicker && (
        <DateTimePicker
          value={tempTime}
          mode="time"
          display="default"
          onChange={handleTimeChange}
        />
      )}
    </ImageBackground>
  );
};

export default FacilityOnboarding;

