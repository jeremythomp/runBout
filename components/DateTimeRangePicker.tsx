import DateTimePicker from "@react-native-community/datetimepicker";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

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
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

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

  const handleStartDateTimePress = () => {
    setShowStartDatePicker(true);
  };

  const handleEndDateTimePress = () => {
    setShowEndDatePicker(true);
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

      {/* Date/Time Pickers */}
      {showStartDatePicker && (
        <DateTimePicker
          value={startValue}
          mode="date"
          display="default"
          onChange={handleStartDateChange}
        />
      )}

      {showStartTimePicker && (
        <DateTimePicker
          value={startValue}
          mode="time"
          display="default"
          onChange={handleStartTimeChange}
        />
      )}

      {showEndDatePicker && (
        <DateTimePicker
          value={endValue}
          mode="date"
          display="default"
          onChange={handleEndDateChange}
        />
      )}

      {showEndTimePicker && (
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