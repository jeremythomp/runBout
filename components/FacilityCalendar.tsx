import { Event } from "@/services/EventService";
import React, { useCallback, useMemo } from "react";
import { Text, TouchableOpacity, View } from "react-native";

interface FacilityCalendarProps {
  events: Event[];
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  pendingRequests?: { requestedDate: Date }[];
}

const DAYS_OF_WEEK = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

// Event dot colors - cycle through these
const DOT_COLORS = ["#00B0FF", "#53E8F9", "#3ADE53", "#FFC107"];

interface CalendarDay {
  date: Date;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  eventCount: number;
  pendingCount: number;
}

const FacilityCalendar: React.FC<FacilityCalendarProps> = ({
  events,
  selectedDate,
  onDateSelect,
  pendingRequests,
}) => {
  // Get current month and year from selected date
  const currentMonth = selectedDate.getMonth();
  const currentYear = selectedDate.getFullYear();

  // Calculate events per day for the current month view
  const eventsByDate = useMemo(() => {
    const map = new Map<string, number>();
    events.forEach((event) => {
      const eventDate = new Date(event.startsAt);
      const key = eventDate.toDateString();
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [events]);

  const pendingByDate = useMemo(() => {
    const map = new Map<string, number>();
    (pendingRequests ?? []).forEach((req) => {
      const key = new Date(req.requestedDate).toDateString();
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [pendingRequests]);

  // Generate calendar days for the month
  const calendarDays = useMemo(() => {
    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // First day of the current month
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const startingDayOfWeek = firstDayOfMonth.getDay();

    // Last day of the current month
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();

    // Days from previous month
    const prevMonth = new Date(currentYear, currentMonth, 0);
    const daysInPrevMonth = prevMonth.getDate();

    // Add days from previous month
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const date = new Date(currentYear, currentMonth - 1, day);
      const key = date.toDateString();
      days.push({
        date,
        day,
        isCurrentMonth: false,
        isToday: key === today.toDateString(),
        eventCount: eventsByDate.get(key) || 0,
        pendingCount: pendingByDate.get(key) || 0,
      });
    }

    // Add days from current month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day);
      const key = date.toDateString();
      days.push({
        date,
        day,
        isCurrentMonth: true,
        isToday: key === today.toDateString(),
        eventCount: eventsByDate.get(key) || 0,
        pendingCount: pendingByDate.get(key) || 0,
      });
    }

    // Add days from next month to complete the grid (6 rows)
    const remainingDays = 42 - days.length; // 6 rows × 7 days = 42
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(currentYear, currentMonth + 1, day);
      const key = date.toDateString();
      days.push({
        date,
        day,
        isCurrentMonth: false,
        isToday: key === today.toDateString(),
        eventCount: eventsByDate.get(key) || 0,
        pendingCount: pendingByDate.get(key) || 0,
      });
    }

    return days;
  }, [currentMonth, currentYear, eventsByDate, pendingByDate]);

  // Check if a date is selected
  const isSelected = useCallback(
    (date: Date) => {
      return date.toDateString() === selectedDate.toDateString();
    },
    [selectedDate]
  );

  // Navigate to previous month
  const goToPreviousMonth = useCallback(() => {
    const newDate = new Date(currentYear, currentMonth - 1, 1);
    onDateSelect(newDate);
  }, [currentMonth, currentYear, onDateSelect]);

  // Navigate to next month
  const goToNextMonth = useCallback(() => {
    const newDate = new Date(currentYear, currentMonth + 1, 1);
    onDateSelect(newDate);
  }, [currentMonth, currentYear, onDateSelect]);

  const renderDots = (eventCount: number, pendingCount: number) => {
    if (eventCount === 0 && pendingCount === 0) return null;
    const dotCount = Math.min(eventCount, 4);

    return (
      <View className="mt-0.5 gap-[2px]">
        {eventCount > 0 && (
          <View className="flex-row justify-center gap-[2px]">
            {Array.from({ length: dotCount }).map((_, index) => (
              <View
                key={index}
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: DOT_COLORS[index % DOT_COLORS.length] }}
              />
            ))}
          </View>
        )}
        {pendingCount > 0 && (
          <View className="flex-row justify-center gap-[2px]">
            {Array.from({ length: Math.min(pendingCount, 3) }).map((_, i) => (
              <View
                key={i}
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: "#FFC107" }}
              />
            ))}
          </View>
        )}
      </View>
    );
  };

  // Split days into weeks (rows)
  const weeks = useMemo(() => {
    const result: CalendarDay[][] = [];
    for (let i = 0; i < calendarDays.length; i += 7) {
      result.push(calendarDays.slice(i, i + 7));
    }
    return result;
  }, [calendarDays]);

  return (
    <View>
      {/* Month Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={goToPreviousMonth} className="mr-2 p-1">
            <Text className="text-lg text-[#626670]">‹</Text>
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-[#626670]">
            {MONTHS[currentMonth]}
          </Text>
          <TouchableOpacity onPress={goToNextMonth} className="ml-2 p-1">
            <Text className="text-lg text-[#626670]">›</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Day Headers */}
      <View className="mb-2 flex-row">
        {DAYS_OF_WEEK.map((day, index) => (
          <View key={index} className="flex-1 items-center">
            <Text className="text-[11px] font-bold tracking-wider text-[#00B0FF]">
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid */}
      <View>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} className="flex-row">
            {week.map((dayData, dayIndex) => {
              const selected = isSelected(dayData.date);

              return (
                <TouchableOpacity
                  key={dayIndex}
                  onPress={() => onDateSelect(dayData.date)}
                  className="flex-1 items-center py-2"
                >
                  <View
                    className={`h-5 min-w-5 items-center justify-center rounded-sm px-1 ${
                      selected ? "bg-[#00B0FF]" : ""
                    }`}
                  >
                    <Text
                      className={`text-[14px] font-bold tracking-wider ${
                        selected
                          ? "text-white"
                          : dayData.isCurrentMonth
                          ? "text-[#626670]"
                          : "text-[#ACB2C0]"
                      }`}
                    >
                      {dayData.day}
                    </Text>
                  </View>
                  {renderDots(dayData.eventCount, dayData.pendingCount)}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};

export default FacilityCalendar;

