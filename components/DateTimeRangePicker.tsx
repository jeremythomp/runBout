import DateTimePicker from "@react-native-community/datetimepicker";
import React, { useState, useEffect } from "react";
import { Dimensions, Modal, Platform, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from "react-native-reanimated";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

interface DateTimeRangePickerProps {
  startValue: Date;
  endValue: Date;
  onStartChange: (date: Date) => void;
  onEndChange: (date: Date) => void;
  startError?: string;
  endError?: string;
  startLabel?: string;
  endLabel?: string;
}

type PickerType = "start" | "end" | null;
type PickerStep = "date" | "time";

const DateTimeRangePicker: React.FC<DateTimeRangePickerProps> = ({
  startValue,
  endValue,
  onStartChange,
  onEndChange,
  startError,
  endError,
  startLabel = "Starts",
  endLabel = "Ends",
}) => {
  // iOS state management
  const [showModal, setShowModal] = useState(false);
  const [internalVisible, setInternalVisible] = useState(false);
  const [currentPickerType, setCurrentPickerType] = useState<PickerType>(null);
  const [currentStep, setCurrentStep] = useState<PickerStep>("date");
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [tempTime, setTempTime] = useState<Date>(new Date());

  // Animation values for iOS modal
  const backdropOpacity = useSharedValue(0);
  const slideOffset = useSharedValue(SCREEN_HEIGHT);

  // Android state management (keep existing behavior)
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  // Handle open/close animations for iOS modal
  useEffect(() => {
    if (showModal) {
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
  }, [showModal, backdropOpacity, slideOffset]);

  // Animated styles
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideOffset.value }],
  }));

  const formatDateTimeForDisplay = (date: Date) => {
    const dateStr = date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "2-digit",
    });
    const timeStr = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    return `${dateStr}  ${timeStr}`;
  };

  // iOS handlers
  const handleStartDateTimePress = () => {
    if (Platform.OS === "ios") {
      setCurrentPickerType("start");
      setCurrentStep("date");
      setTempDate(startValue);
      setTempTime(startValue);
      setShowModal(true);
    } else {
      // Android: use native pickers
      setShowStartDatePicker(true);
    }
  };

  const handleEndDateTimePress = () => {
    if (Platform.OS === "ios") {
      setCurrentPickerType("end");
      setCurrentStep("date");
      setTempDate(endValue);
      setTempTime(endValue);
      setShowModal(true);
    } else {
      // Android: use native pickers
      setShowEndDatePicker(true);
    }
  };

  const handleCancel = () => {
    setShowModal(false);
    setCurrentPickerType(null);
    setCurrentStep("date");
  };

  const handleConfirm = () => {
    if (currentStep === "date") {
      // Move to time selection
      setCurrentStep("time");
    } else {
      // Final confirmation - combine date and time
      const finalDateTime = new Date(tempDate);
      finalDateTime.setHours(tempTime.getHours(), tempTime.getMinutes(), 0, 0);
      
      if (currentPickerType === "start") {
        onStartChange(finalDateTime);
      } else if (currentPickerType === "end") {
        onEndChange(finalDateTime);
      }
      
      // Close modal
      setShowModal(false);
      setCurrentPickerType(null);
      setCurrentStep("date");
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (selectedDate) {
      setTempDate(selectedDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (selectedTime) {
      setTempTime(selectedTime);
    }
  };

  // Android handlers (keep existing behavior)
  const handleStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      const currentTime = startValue;
      const newDate = new Date(selectedDate);
      newDate.setHours(currentTime.getHours(), currentTime.getMinutes());
      onStartChange(newDate);
      // After selecting date, show time picker
      setShowStartTimePicker(true);
    }
  };

  const handleStartTimeChange = (event: any, selectedTime?: Date) => {
    setShowStartTimePicker(false);
    if (selectedTime) {
      const currentDate = startValue;
      const newDateTime = new Date(currentDate);
      newDateTime.setHours(selectedTime.getHours(), selectedTime.getMinutes());
      onStartChange(newDateTime);
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      const currentTime = endValue;
      const newDate = new Date(selectedDate);
      newDate.setHours(currentTime.getHours(), currentTime.getMinutes());
      onEndChange(newDate);
      // After selecting date, show time picker
      setShowEndTimePicker(true);
    }
  };

  const handleEndTimeChange = (event: any, selectedTime?: Date) => {
    setShowEndTimePicker(false);
    if (selectedTime) {
      const currentDate = endValue;
      const newDateTime = new Date(currentDate);
      newDateTime.setHours(selectedTime.getHours(), selectedTime.getMinutes());
      onEndChange(newDateTime);
    }
  };

  return (
    <View>
      {/* Grouped Start and End DateTime Pickers */}
      <View className="rounded-xl border border-gray-200 bg-white">
        <TouchableOpacity
          onPress={handleStartDateTimePress}
          className="flex-row items-center justify-between px-4 py-3"
        >
          <Text className="font-medium text-[#969696]">{startLabel}</Text>
          <Text className="text-gray-700">
            {formatDateTimeForDisplay(startValue)}
          </Text>
        </TouchableOpacity>

        {/* Separator line */}
        <View className="mx-4 h-px bg-gray-200" />

        <TouchableOpacity
          onPress={handleEndDateTimePress}
          className="flex-row items-center justify-between px-4 py-3"
        >
          <Text className="font-medium text-[#969696]">{endLabel}</Text>
          <Text className="text-gray-700">
            {formatDateTimeForDisplay(endValue)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error messages for datetime fields */}
      {startError && (
        <Text className="mt-1 text-sm text-red-500">{startError}</Text>
      )}
      {endError && (
        <Text className="mt-1 text-sm text-red-500">{endError}</Text>
      )}

      {/* iOS Modal for Date/Time Selection */}
      {Platform.OS === "ios" && internalVisible && (
        <Modal
          visible={internalVisible}
          transparent
          animationType="none"
          onRequestClose={handleCancel}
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
                onPress={handleCancel}
              />
            </Animated.View>

            {/* Animated Content */}
            <Animated.View 
              style={contentStyle}
              className="rounded-t-[20px] bg-white pb-8"
            >
              <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4">
                <TouchableOpacity onPress={handleCancel}>
                  <Text className="text-base font-semibold text-gray-700">Cancel</Text>
                </TouchableOpacity>
                <Text className="text-base font-semibold text-gray-700">
                  {currentStep === "date" ? "Select Date" : "Select Time"}
                </Text>
                <TouchableOpacity onPress={handleConfirm}>
                  <Text className="text-base font-semibold text-blue-500">Confirm</Text>
                </TouchableOpacity>
              </View>
              {currentStep === "date" ? (
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="spinner"
                  onChange={handleDateChange}
                  style={{ backgroundColor: 'white' }}
                  textColor="#000000"
                />
              ) : (
                <DateTimePicker
                  value={tempTime}
                  mode="time"
                  display="spinner"
                  onChange={handleTimeChange}
                  style={{ backgroundColor: 'white' }}
                  textColor="#000000"
                />
              )}
            </Animated.View>
          </View>
        </Modal>
      )}

      {/* Android Native Pickers */}
      {Platform.OS === "android" && showStartDatePicker && (
        <DateTimePicker
          value={startValue}
          mode="date"
          display="default"
          onChange={handleStartDateChange}
        />
      )}

      {Platform.OS === "android" && showStartTimePicker && (
        <DateTimePicker
          value={startValue}
          mode="time"
          display="default"
          onChange={handleStartTimeChange}
        />
      )}

      {Platform.OS === "android" && showEndDatePicker && (
        <DateTimePicker
          value={endValue}
          mode="date"
          display="default"
          onChange={handleEndDateChange}
        />
      )}

      {Platform.OS === "android" && showEndTimePicker && (
        <DateTimePicker
          value={endValue}
          mode="time"
          display="default"
          onChange={handleEndTimeChange}
        />
      )}
    </View>
  );
};

export default DateTimeRangePicker; 