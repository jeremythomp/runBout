import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Dimensions,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getAuth } from "@react-native-firebase/auth";
import { doc, updateDoc, getFirestore } from "@react-native-firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { openingHoursSchema, OpeningHoursFormData, DaySchedule } from "@/schemas/facility";
import { useUserStore } from "@/stores/userStore";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface OpeningHoursEditModalProps {
  visible: boolean;
  onClose: () => void;
  initialData?: any;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function OpeningHoursEditModal({
  visible,
  onClose,
  initialData,
}: OpeningHoursEditModalProps) {
  const [loading, setLoading] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tempTime, setTempTime] = useState(new Date());
  const [currentPickerDay, setCurrentPickerDay] = useState("");
  const [currentPickerType, setCurrentPickerType] = useState<"open" | "close">("open");
  
  const loadCurrentUser = useUserStore(state => state.loadCurrentUser);

  // Animation values
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

  const defaultSchedule = DAYS.reduce((acc, day) => {
    acc[day] = { isOpen: false, openTime: "09:00 AM", closeTime: "05:00 PM" };
    return acc;
  }, {} as Record<string, DaySchedule>);

  const { control, handleSubmit, setValue, watch, reset } = useForm<OpeningHoursFormData>({
    resolver: zodResolver(openingHoursSchema),
    defaultValues: initialData || defaultSchedule,
  });

  const schedule = watch();

  // Handle open/close animations
  useEffect(() => {
    if (visible) {
      setInternalVisible(true);
      backdropOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
      slideOffset.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) });
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.ease) });
      slideOffset.value = withTiming(SCREEN_HEIGHT, { 
        duration: 250, 
        easing: Easing.in(Easing.cubic) 
      }, () => {
        runOnJS(setInternalVisible)(false);
      });
    }
  }, [visible, backdropOpacity, slideOffset]);

  useEffect(() => {
    if (visible && initialData) {
      reset(initialData);
    }
  }, [visible, initialData, reset]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const formatTime = (date: Date): string => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  };

  const parseTime = (timeStr: string): Date => {
    const [time, period] = timeStr.split(" ");
    const [hours, minutes] = time.split(":").map(Number);
    const date = new Date();
    let hour24 = hours;
    if (period === "PM" && hours !== 12) hour24 += 12;
    if (period === "AM" && hours === 12) hour24 = 0;
    date.setHours(hour24, minutes, 0, 0);
    return date;
  };

  const toggleDay = (day: string) => {
    const currentSchedule = schedule[day];
    setValue(`${day}.isOpen` as any, !currentSchedule.isOpen);
  };

  const openTimePicker = (day: string, type: "open" | "close") => {
    setCurrentPickerDay(day);
    setCurrentPickerType(type);
    const timeStr = type === "open" ? schedule[day].openTime : schedule[day].closeTime;
    setTempTime(parseTime(timeStr));
    setShowTimePicker(true);
  };

  const updateTime = (time: Date) => {
    const timeStr = formatTime(time);
    const timeField = currentPickerType === "open" ? "openTime" : "closeTime";
    setValue(`${currentPickerDay}.${timeField}` as any, timeStr);
  };

  const handleConfirmTime = () => {
    updateTime(tempTime);
    setShowTimePicker(false);
  };

  const onSubmit = async (data: OpeningHoursFormData) => {
    setLoading(true);
    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        Alert.alert("Error", "No authenticated user found");
        setLoading(false);
        return;
      }

      const db = getFirestore();
      await updateDoc(doc(db, "users", user.uid), {
        openingHours: data,
        updatedAt: new Date(),
      });

      // Reload user data
      await loadCurrentUser(true);

      Alert.alert("Success", "Opening hours updated successfully");
      onClose();
    } catch (error) {
      console.error("Error updating opening hours:", error);
      Alert.alert("Error", "Failed to update opening hours. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderDayRow = (day: string) => {
    const dayData = schedule[day];

    return (
      <View key={day}>
        <View className="flex-row items-center py-3">
          {/* Custom Checkbox */}
          <TouchableOpacity
            onPress={() => toggleDay(day)}
            className="mr-3"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View 
              className="h-5 w-5 items-center justify-center rounded border-2"
              style={{ borderColor: dayData.isOpen ? '#00B0FF' : '#ACB2C0' }}
            >
              {dayData.isOpen && (
                <View className="h-3 w-3 rounded-sm bg-[#00B0FF]" />
              )}
            </View>
          </TouchableOpacity>

          {/* Day Name */}
          <Text className="flex-1 text-sm font-medium text-gray-700">{day}</Text>

          {/* Time Display or Closed */}
          {dayData.isOpen ? (
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => openTimePicker(day, "open")}
                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              >
                <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-gray-100 px-3 py-1">
                  <Text className="text-xs font-medium text-gray-800">{dayData.openTime}</Text>
                </View>
              </TouchableOpacity>
              <Text className="mx-2 text-xs text-gray-600">-</Text>
              <TouchableOpacity
                onPress={() => openTimePicker(day, "close")}
                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
              >
                <View className="items-center justify-center rounded-full border border-[#00B0FF] bg-gray-100 px-3 py-1">
                  <Text className="text-xs font-medium text-gray-800">{dayData.closeTime}</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <Text className="text-sm text-gray-400">Closed</Text>
          )}
        </View>
        {day !== "Sunday" && <View className="h-px bg-gray-200" />}
      </View>
    );
  };

  if (!internalVisible) return null;

  return (
    <Modal
      visible={internalVisible}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end">
        {/* Animated Backdrop */}
        <Animated.View 
          style={[
            { 
              position: 'absolute', 
              top: 0, 
              left: 0, 
              right: 0, 
              bottom: 0, 
              backgroundColor: 'rgba(0,0,0,0.5)' 
            },
            backdropStyle
          ]}
        >
          <TouchableOpacity 
            style={{ flex: 1 }} 
            activeOpacity={1} 
            onPress={onClose}
          />
        </Animated.View>

        {/* Animated Content */}
        <Animated.View 
          style={[{ maxHeight: '90%' }, contentStyle]}
          className="rounded-t-3xl bg-white"
        >
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-gray-200 px-6 py-4">
            <Text className="text-xl font-bold text-gray-800">
              Edit Opening Hours
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView className="px-6 py-4">
            <Text className="mb-4 text-sm text-gray-600">
              Select the days you're open and set your hours
            </Text>
            {DAYS.map((day) => renderDayRow(day))}
          </ScrollView>

          {/* Footer */}
          <View className="border-t border-gray-200 px-6 py-4">
            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              className={`rounded-lg py-4 ${loading ? "bg-gray-400" : "bg-[#00B0FF]"}`}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-center text-base font-bold text-white">
                  Save Changes
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      {/* Time Picker */}
      {showTimePicker && (
        <Modal transparent animationType="fade">
          <View className="flex-1 items-center justify-center bg-black/50">
            <View className="w-4/5 rounded-2xl bg-white p-6">
              <Text className="mb-4 text-center text-lg font-semibold text-gray-800">
                Select {currentPickerType === "open" ? "Opening" : "Closing"} Time
              </Text>
              <DateTimePicker
                value={tempTime}
                mode="time"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(event, selectedDate) => {
                  if (selectedDate) setTempTime(selectedDate);
                }}
              />
              <View className="mt-4 flex-row justify-between gap-3">
                <TouchableOpacity
                  onPress={() => setShowTimePicker(false)}
                  className="flex-1 rounded-lg border border-gray-300 py-3"
                >
                  <Text className="text-center font-semibold text-gray-700">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleConfirmTime}
                  className="flex-1 rounded-lg bg-[#00B0FF] py-3"
                >
                  <Text className="text-center font-semibold text-white">
                    Confirm
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </Modal>
  );
}

